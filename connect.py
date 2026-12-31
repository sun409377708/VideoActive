"""Idempotent user-level registration. Keep unrelated settings and reject conflicts."""

import datetime, json, os, shutil, tomllib
from pathlib import Path

root = Path(__file__).resolve().parent
home = Path.home()
name = "local-video"
cmd = str(root / name)
entry = {"command": cmd, "args": ["mcp"]}
changes = {}
destinations = [
    ".cursor/mcp.json",
    ".gemini/config/mcp_config.json",
    ".gemini/antigravity/mcp_config.json",
    ".codex/config.toml",
]
for dest in destinations:
    f = home / dest
    old = f.read_text() if f.exists() else ""
    config = (
        tomllib.loads(old)
        if dest.endswith(".toml")
        else json.loads(old.strip() or "{}")
    )
    servers = config.setdefault(
        "mcp_servers" if dest.endswith(".toml") else "mcpServers", {}
    )
    if name in servers:
        if any(servers[name].get(k) != v for k, v in entry.items()):
            raise ValueError(f"Conflicting server in {dest}")
        continue
    servers[name] = entry
    new = json.dumps(config, indent=2, ensure_ascii=False) + "\n"
    if dest.endswith(".toml"):
        new = (
            old
            + "\n[mcp_servers.local-video]\ncommand = "
            + json.dumps(cmd)
            + '\nargs = ["mcp"]\nstartup_timeout_sec = 30\n'
        )
        tomllib.loads(new)
    changes[f] = new
links = {home / ".local/bin" / name: root / name}
for base in [
    ".agents/skills",
    ".cursor/skills",
    ".gemini/config/skills",
    ".gemini/antigravity/skills",
]:
    for skill in (root / "skills").glob("*/SKILL.md"):
        links[home / base / skill.parent.name] = skill.parent
links[home / ".local/bin/better-icons"] = root / "node_modules/.bin/better-icons"
for f, t in links.items():
    if not t.exists():
        raise ValueError(f"Missing: {t}")

    if os.path.lexists(f) and f.resolve() != t.resolve():
        raise ValueError(f"Conflict: {f}")
for f, t in links.items():
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        f.symlink_to(t)
for f, new in changes.items():
    f.parent.mkdir(parents=True, exist_ok=True)
    if f.exists():
        shutil.copy2(
            f,
            f.with_name(
                f.name
                + ".pre-local-video-"
                + datetime.datetime.now().strftime("%Y%m%d%H%M%S")
            ),
        )
    tmp = f.with_name(".local-video-" + str(os.getpid()))
    with tmp.open("x") as out:
        tmp.chmod(0o600)
        out.write(new)
    tmp.replace(f)
    print(f)
