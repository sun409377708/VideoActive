import argparse, datetime, fcntl, json, os, re, shutil, subprocess as sp, sys, time, uuid, wave
from pathlib import Path
from creative import (
    Draft,
    video_skills,
    find_icons,
    get_draft,
    select_style,
    save as store_draft,
)
from typing import Literal, Any
from pydantic import BaseModel, ConfigDict, Field

ROOT = Path(__file__).resolve().parent
TTS = ROOT.parent / "qwen-tts"
JOBS = ROOT / "jobs"
JOBS.mkdir(mode=0o700, exist_ok=True)
BIN = ROOT / "node_modules/.bin/remotion"
BROWSER = next(
    iter(
        sorted(
            (Path.home() / ".cache/puppeteer/chrome-headless-shell").glob(
                "**/chrome-headless-shell"
            ),
            reverse=True,
        )
    ),
    Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
)
Voice = Literal["serena", "vivian", "uncle_fu", "dylan", "eric"]
VOICES = {
    "serena": "普通话女声",
    "vivian": "普通话女声",
    "uncle_fu": "普通话男声",
    "dylan": "北京话",
    "eric": "四川话",
}
TEMPLATES = {"cinema": "自然纪实", "ink": "浅色插画", "night": "深色动效"}


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Scene(Strict):
    take: int = Field(default=0, ge=0, le=100000)
    title: str = Field(min_length=1, max_length=16)
    text: str = Field(min_length=1, max_length=180)
    graphic: Literal[
        "pulse",
        "orbit",
        "clock",
        "water",
        "wave",
        "sun",
        "check",
        "mountain",
        "forest",
        "river",
        "fern",
        "birds",
        "stars",
    ] = "orbit"


class Brief(Strict):
    title: str = Field(min_length=1, max_length=20)
    scenes: list[Scene] = Field(min_length=1, max_length=30)
    voice: Voice = "serena"
    style: str = Field(
        default="普通话，语气自然亲切，像给朋友讲科学知识，语速适中。", max_length=180
    )
    template: Literal["ink", "night", "cinema"] = "ink"
    layout: Literal["portrait", "landscape"] = "portrait"
    subtitles: bool = True
    chapterTitles: bool = False
    seed: int = Field(default=42, ge=0, le=2147483647)


def dump(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2))
    tmp.replace(path)


def read(path):
    return json.loads(path.read_text())


def folder(job_id):
    if (
        not re.fullmatch("[0-9a-f]{16}", job_id)
        or not (JOBS / job_id / "status.json").is_file()
    ):
        raise ValueError("Unknown job ID")
    return JOBS / job_id


def state(d, stage, **kw):
    dump(d / "status.json", dict(job_id=d.name, stage=stage, directory=str(d), **kw))


def status(job_id: str) -> dict[str, Any]:
    """Check a job until done or failed. Returns absolute output paths."""
    d = folder(job_id)
    result = read(d / "status.json")
    if result["stage"] not in ("done", "failed") and (d / "pid").exists():
        try:
            os.kill(int((d / "pid").read_text()), 0)
        except ProcessLookupError:
            result = read(d / "status.json")
        else:
            return result
        if result["stage"] not in ("done", "failed"):
            return dict(
                result, stage="failed", error="Worker exited. Check worker.log."
            )
    return result


def start(b, kind, source=None, proposal=None):
    d = JOBS / uuid.uuid4().hex[:16]
    d.mkdir(mode=0o700)
    dump(d / "brief.json", b.model_dump())
    if proposal:
        import pitch

        pitch.prepare(d, *proposal)
    state(d, "queued")
    with (d / "worker.log").open("w") as log:
        worker = sp.Popen(
            [
                sys.executable,
                str(ROOT / "studio.py"),
                "_worker",
                d.name,
                kind,
                source or "",
            ],
            cwd=ROOT,
            start_new_session=True,
            stdin=sp.DEVNULL,
            stdout=log,
            stderr=sp.STDOUT,
        )
        (d / "pid").write_text(str(worker.pid))
    return status(d.name)


def render_video(brief: Brief) -> dict[str, Any]:
    """Queue a narrated Remotion MP4 from a structured brief. Poll status(job_id)."""
    return start(brief, "video")


def generate_speech(
    text: str, voice: Voice = "serena", style: str = "自然亲切，语速适中。"
) -> dict[str, Any]:
    """Queue local Chinese WAV plus SRT. Each nonblank line is one segment, max 180 characters."""
    return start(
        Brief(
            title="配音",
            voice=voice,
            style=style,
            scenes=[
                Scene(title="配音", text=x) for x in text.splitlines() if x.strip()
            ],
        ),
        "speech",
    )


def generate_subtitles(job_id: str) -> dict[str, Any]:
    """Return SRT from this studio's measured narration segments (not ASR)."""
    f = folder(job_id) / "subtitles.srt"
    if not f.exists():
        raise ValueError("Subtitles are not ready")
    return dict(path=str(f), srt=f.read_text())


def preview_video(job_id: str) -> dict[str, Any]:
    """Get rendered contact sheet, playable file and metadata."""
    d = folder(job_id)
    if not (d / "preview.jpg").exists() or status(job_id)["stage"] != "done":
        raise ValueError("No completed video for this ID")
    return dict(
        image=str(d / "preview.jpg"),
        video=str(d / "video.mp4"),
        info=read(d / "metadata.json"),
    )


def list_templates() -> dict[str, Any]:
    """Available templates, JSON example and scene artwork choices."""
    return dict(
        templates=TEMPLATES,
        example=read(ROOT / "examples/demo.json"),
        graphics=Scene.model_json_schema()["properties"]["graphic"]["enum"],
        layouts=["landscape", "portrait"],
    )


def list_voices() -> dict[str, Any]:
    """Available local Chinese voices."""
    return VOICES


def doctor() -> dict[str, Any]:
    """Check local rendering dependencies."""
    paths = {
        "python": TTS / ".venv/bin/python",
        "model": TTS / "model/model.safetensors",
        "tokenizer": TTS / "model/speech_tokenizer/model.safetensors",
        "tts": TTS / "speak.py",
        "browser": BROWSER,
        "remotion": BIN,
        "cinetic": ROOT.parent / ".agents/skills/cinetic-studio/SKILL.md",
    }
    checks = {k: p.is_file() for k, p in paths.items()}
    checks.update({b: bool(shutil.which(b)) for b in ["ffmpeg", "ffprobe", "node"]})
    return dict(ready=all(checks.values()), checks=checks, root=str(ROOT))


def stamp(ms):
    sec, ms = divmod(ms, 1000)
    mins, sec = divmod(sec, 60)
    return f"{mins // 60:02}:{mins % 60:02}:{sec:02},{ms:03}"


def assemble(d, b):
    timeline = []
    subs = []
    frames = 0
    with wave.open(str(d / "voice.wav"), "wb") as dst:
        dst.setparams((1, 2, 24000, 0, "NONE", ""))
        for i, s in enumerate(b.scenes):
            with wave.open(str(d / f"{i}.wav")) as src:
                if src.getparams()[:3] != (1, 2, 24000):
                    raise ValueError("Expected 24 kHz mono PCM")
                n = src.getnframes()
                data = src.readframes(n)
            count = (n + 799) // 800 + 10
            dst.writeframes(
                b"\0" * 6400 + data + b"\0" * (2 * (count * 800 - n - 3200))
            )
            cues = []
            chars = 0
            for part in re.findall(
                r".{1,16}(?:[，。！？；、]|$)|.{1,16}", s.text.replace("\n", " ")
            ):
                a = frames + 4 + round(n * chars / len(s.text) / 800)
                chars += len(part)
                z = frames + 4 + round(n * chars / len(s.text) / 800)
                if z <= a:
                    continue
                cues.append(dict(start=a, end=z, text=part))
                subs.append(
                    f"{len(subs) + 1}\n{stamp(round(a * 1000 / 30))} --> {stamp(round(z * 1000 / 30))}\n{part}\n"
                )
            timeline.append(
                dict(**s.model_dump(), start=frames, frames=count, cues=cues)
            )
            frames += count
    (d / "subtitles.srt").write_text("\n".join(subs))
    props = dict(**b.model_dump(exclude={"scenes"}), scenes=timeline, frames=frames)
    dump(d / "timeline.json", props)
    return frames


def run(d, kind, source):
    b = Brief.model_validate(read(d / "brief.json"))
    with (JOBS / ".lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        state(d, "narrating")
        if source and (d / "review.json").exists():
            for i in range(len(read(folder(source) / "brief.json")["scenes"])):
                shutil.copyfile(folder(source) / f"{i}.wav", d / f"{i}.wav")
        if source and not (d / "review.json").exists():
            for i in range(len(b.scenes)):
                shutil.copyfile(folder(source) / f"{i}.wav", d / f"{i}.wav")
        else:
            sp.run(
                [TTS / ".venv/bin/python", ROOT / "narrate.py", d],
                check=True,
                timeout=2400,
            )
        frames = assemble(d, b)
        files = ["voice.wav", "subtitles.srt", "brief.json", "timeline.json"]
        if (d / "review.json").exists():
            files += ["proposal.md", "plan.json", "review.json"]
        if kind == "video":
            state(d, "rendering", frames=frames)
            raw = d / "silent.mp4"
            sp.run(
                [
                    BIN,
                    "render",
                    str(d / "entry.tsx") if (d / "entry.tsx").exists() else "index.tsx",
                    "LocalVideo",
                    raw,
                    "--props=" + str(d / "timeline.json"),
                    "--browser-executable=" + str(BROWSER),
                    "--concurrency=3",
                    "--crf=16",
                    "--image-format=png",
                ],
                cwd=ROOT,
                check=True,
                timeout=3600,
            )
            state(d, "finishing")
            video = d / "video.mp4"
            sp.run(
                [
                    "ffmpeg",
                    "-v",
                    "error",
                    "-i",
                    raw,
                    "-i",
                    d / "voice.wav",
                    "-c:v",
                    "copy",
                    "-af",
                    "loudnorm=I=-16:TP=-2:LRA=8,aresample=48000",
                    "-c:a",
                    "aac",
                    "-b:a",
                    "192k",
                    "-movflags",
                    "+faststart",
                    video,
                ],
                check=True,
            )
            meta = json.loads(
                sp.check_output(
                    [
                        "ffprobe",
                        "-v",
                        "error",
                        "-count_frames",
                        "-show_entries",
                        "stream=codec_type,width,height,duration,nb_read_frames",
                        "-of",
                        "json",
                        video,
                    ]
                )
            )
            v, a = meta["streams"]
            if (
                int(v["nb_read_frames"]) != frames
                or a["codec_type"] != "audio"
                or abs(float(a["duration"]) - frames / 30) > 0.1
            ):
                raise RuntimeError("AV verification failed")
            dump(d / "metadata.json", meta)
            picks = "+".join(
                f"eq(n\\,{s['start'] + s['frames'] // 2})"
                for s in read(d / "timeline.json")["scenes"][:6]
            )
            k = min(6, len(b.scenes))
            cols = min(3, k)
            sp.run(
                [
                    "ffmpeg",
                    "-v",
                    "error",
                    "-i",
                    video,
                    "-vf",
                    f"select={picks},scale=400:-2,tile={cols}x{(k + cols - 1) // cols}",
                    "-frames:v",
                    "1",
                    "-q:v",
                    "2",
                    d / "preview.jpg",
                ],
                check=True,
            )
            raw.unlink()
            files += ["video.mp4", "preview.jpg", "metadata.json"]
        state(
            d,
            "done",
            duration=round(frames / 30, 3),
            files={f: str(d / f) for f in files},
        )


def restyle(
    job_id: str,
    template: Literal["ink", "night", "cinema"],
    layout: Literal["portrait", "landscape"],
) -> dict[str, Any]:
    """Render a different theme or layout reusing completed voice segments."""
    if status(job_id)["stage"] != "done":
        raise ValueError("Job incomplete")
    b = Brief.model_validate(read(folder(job_id) / "brief.json"))
    b.template = template
    b.layout = layout
    return start(b, "video", job_id)


def list_projects() -> dict[str, Any]:
    """List shared web editor projects with revision numbers."""
    import projects

    return {"projects": projects.list_all()}


def save_project(
    brief: Brief, project_id: str = "", revision: int = 0
) -> dict[str, Any]:
    """Create an editable project or save changes with its current revision."""
    import projects

    return projects.save(brief.model_dump(), project_id, revision)


def create_draft(brief: Brief, draft: Draft) -> dict[str, Any]:
    """Save a full agent-written script with art options before drawing. Does not synthesize or render."""
    return store_draft(draft, brief)


def get_pitch(job_id: str) -> dict[str, Any]:
    """Read script, art direction and review state of an agent-authored pitch."""
    d = folder(job_id)
    if not (d / "plan.json").is_file():
        raise ValueError("No pitch for this ID")
    return dict(
        job=status(job_id), plan=read(d / "plan.json"), review=read(d / "review.json")
    )


def submit_pitch(path, approved=None):
    import pitch

    plan, b = pitch.load(path / "plan.json", Brief)
    if approved:
        if status(approved.name)["stage"] != "done":
            raise ValueError("样片未完成")
        pitch.verify(approved)
        for i in range(1, plan.preview + 1):
            original = f"Shot{i}.tsx"
            if (path / original).exists() and (path / original).read_bytes() != (
                approved / original
            ).read_bytes():
                raise ValueError("开场动画已改动，请先出新版样片")
        if plan.model_dump() != read(approved / "plan.json"):
            raise ValueError("提案已改动，需重新审阅")
    else:
        b.scenes = b.scenes[: plan.preview]
    for i in range(1, len(b.scenes) + 1):
        origin = approved if approved and i <= plan.preview else path
        if not (origin / f"Shot{i}.tsx").is_file():
            raise ValueError(f"缺少 Shot{i}.tsx")
    return start(
        b, "video", approved.name if approved else None, (plan, path, approved)
    )


def serve():
    from mcp.server.fastmcp import FastMCP

    m = FastMCP("local-video", log_level="WARNING")
    for fn in [
        doctor,
        get_pitch,
        video_skills,
        find_icons,
        create_draft,
        get_draft,
        select_style,
        list_projects,
        save_project,
        list_voices,
        list_templates,
        generate_speech,
        render_video,
        status,
        generate_subtitles,
        preview_video,
        restyle,
    ]:
        m.tool()(fn)
    m.run(transport="stdio")


def main():
    if sys.argv[1:2] == ["_worker"]:
        d = folder(sys.argv[2])
        try:
            run(d, *sys.argv[3:])
        except Exception as exc:
            state(d, "failed", error=str(exc), log=str(d / "worker.log"))
            raise
        return
    p = argparse.ArgumentParser(prog="local-video")
    sub = p.add_subparsers(dest="action", required=True)
    for name in ["doctor", "voices", "templates", "mcp", "projects"]:
        sub.add_parser(name)
    for name in ["status", "subtitles", "preview", "wait"]:
        sub.add_parser(name).add_argument("job_id")
    for name in ["render", "speak", "restyle"]:
        q = sub.add_parser(name)
        q.add_argument("--wait", action="store_true")
        if name == "render":
            q.add_argument("file", type=Path)
        if name == "speak":
            q.add_argument("text")
            q.add_argument("--voice", choices=VOICES, default="serena")
            q.add_argument("--style", default="自然亲切，语速适中。")
        if name == "restyle":
            q.add_argument("job_id")
            q.add_argument("--template", choices=TEMPLATES, required=True)
            q.add_argument("--layout", choices=["landscape", "portrait"], required=True)
    sub.add_parser("web")
    add = sub.add_parser("save-project")
    add.add_argument("file", type=Path)
    add.add_argument("--id", default="")
    add.add_argument("--revision", type=int, default=0)
    for action in ["pitch", "finish"]:
        q = sub.add_parser(action)
        q.add_argument("path", type=Path)
        q.add_argument("--wait", action="store_true")
        if action == "finish":
            q.add_argument("--approved", required=True, metavar="PREVIEW_ID")
    sub.add_parser("review").add_argument("job_id")
    sub.add_parser("skills")
    sub.add_parser("draft").add_argument("file", type=Path)
    sub.add_parser("read-draft").add_argument("draft_id")
    pick = sub.add_parser("choose")
    pick.add_argument("draft_id")
    pick.add_argument("choice", type=int, nargs="?", default=0)
    a = p.parse_args()
    if a.action in ["skills", "draft", "read-draft", "choose"]:
        try:
            if a.action == "skills":
                data = video_skills()
            if a.action == "draft":
                raw = read(a.file)
                data = create_draft(
                    Brief.model_validate(raw.pop("brief")), Draft.model_validate(raw)
                )
            if a.action == "read-draft":
                data = get_draft(a.draft_id)
            if a.action == "choose":
                data = select_style(a.draft_id, a.choice)
        except (ValueError, OSError, KeyError) as exc:
            p.error(str(exc))
        print(json.dumps(data, ensure_ascii=False, indent=2))
        return
    if a.action == "web":
        os.execv(str(ROOT / "start.command"), [str(ROOT / "start.command")])
    if a.action == "save-project":
        print(
            json.dumps(
                save_project(Brief.model_validate(read(a.file)), a.id, a.revision),
                ensure_ascii=False,
                indent=2,
            )
        )
        return
    if a.action == "mcp":
        return serve()
    if a.action in ["pitch", "finish"]:
        try:
            r = submit_pitch(
                a.path.resolve(), folder(a.approved) if a.action == "finish" else None
            )
        except (ValueError, OSError) as e:
            p.error(str(e))
    elif a.action == "review":
        r = get_pitch(a.job_id)
    elif a.action == "render":
        r = render_video(Brief.model_validate(read(a.file)))
    elif a.action == "speak":
        r = generate_speech(a.text, a.voice, a.style)
    elif a.action == "restyle":
        r = restyle(a.job_id, a.template, a.layout)
    elif a.action in ["status", "subtitles", "preview", "wait"]:
        r = {
            "status": status,
            "wait": status,
            "subtitles": generate_subtitles,
            "preview": preview_video,
        }[a.action](a.job_id)
    else:
        r = {
            "projects": list_projects,
            "doctor": doctor,
            "voices": list_voices,
            "templates": list_templates,
        }[a.action]()
    if a.action == "wait" or getattr(a, "wait", False):
        while r["stage"] not in ["failed", "done"]:
            time.sleep(1)
            r = status(r["job_id"])
    print(json.dumps(r, ensure_ascii=False, indent=2))
    if r.get("stage") == "failed" or r.get("ready") == False:
        sys.exit(1)


if __name__ == "__main__":
    main()
