import asyncio, json, tomllib, sys
from pathlib import Path
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def check():
    home = Path.home()
    sample = json.loads(
        Path(__file__).with_name("examples").joinpath("draft.json").read_text()
    )
    brief = sample.pop("brief")
    draft_id = None
    for file in [
        ".cursor/mcp.json",
        ".gemini/config/mcp_config.json",
        ".gemini/antigravity/mcp_config.json",
        ".codex/config.toml",
    ]:
        raw = (home / file).read_text()
        cfg = (
            tomllib.loads(raw)["mcp_servers"]
            if file.endswith("toml")
            else json.loads(raw)["mcpServers"]
        )["local-video"]
        params = StdioServerParameters(
            command=cfg["command"],
            args=cfg["args"],
            cwd="/tmp",
            env={"PATH": "/usr/bin:/bin", "HOME": str(home)},
        )
        async with stdio_client(params) as (r, w), ClientSession(r, w) as c:
            await c.initialize()
            tools = await c.list_tools()
            assert {
                "video_skills",
                "find_icons",
                "create_draft",
                "get_draft",
                "select_style",
                "get_pitch",
                "render_video",
            } <= {tool.name for tool in tools.tools}

            async def call(name, **args):
                res = await c.call_tool(name, args)
                assert not res.isError, res.content
                return res.structuredContent or json.loads(res.content[0].text)

            assert (await call("doctor"))["ready"]
            assert "vivian" in await call("list_voices")
            assert all(e["installed"] for e in (await call("video_skills")).values())
            assert (await c.call_tool("status", {"job_id": "../../"})).isError
            assert (
                await c.call_tool(
                    "render_video", {"brief": {"title": "a", "scenes": []}}
                )
            ).isError
            if "--draft" in sys.argv:
                if not draft_id:
                    draft_id = (await call("create_draft", brief=brief, draft=sample))[
                        "draft_id"
                    ]
                    print("draft", draft_id, flush=True)
                saved = await call("get_draft", draft_id=draft_id)
                assert saved["draft"]["beats"] == sample["beats"]
                if file.endswith("toml"):
                    for choice in [0, 2]:
                        version = await call(
                            "select_style", draft_id=draft_id, choice=choice
                        )
                        assert version["choice"] == (choice or sample["recommended"])
                        assert (
                            json.loads(
                                (Path(version["source"]) / "plan.json").read_text()
                            )["preview"]
                            == 2
                        )
                    assert (
                        await c.call_tool(
                            "select_style", {"draft_id": draft_id, "choice": 3}
                        )
                    ).isError
            print(file, "ok", flush=True)
            if (
                len(sys.argv) > 1
                and "--draft" not in sys.argv
                and file == ".cursor/mcp.json"
            ):
                job = await call(
                    "restyle", job_id=sys.argv[1], template="night", layout="landscape"
                )
                print(job, flush=True)
                while job["stage"] not in ("done", "failed"):
                    await asyncio.sleep(2)
                    job = await call("status", job_id=job["job_id"])
                assert job["stage"] == "done", job
                assert (await call("generate_subtitles", job_id=job["job_id"]))["srt"]
                print(await call("preview_video", job_id=job["job_id"]), flush=True)


asyncio.run(check())
