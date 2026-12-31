from pathlib import Path
import json, subprocess as sp, sys, urllib.request as url, concurrent.futures

ROOT = Path(__file__).resolve().parent
DEST = ROOT / "skills"


def install(source):
    repo = source["repo"]
    sha = source["sha"]
    name = "better-icons" if repo.startswith("better-auth") else ""
    paths = [
        k
        for k in source["paths"]
        if not (DEST / (name or Path(k).name) / "SKILL.md").exists()
    ]
    if paths:
        helper = (
            Path.home()
            / ".codex/skills/.system/skill-installer/scripts/install-skill-from-github.py"
        )
        sp.run(
            [
                sys.executable,
                str(helper),
                "--repo",
                repo,
                "--ref",
                sha,
                "--dest",
                str(DEST),
                "--path",
                *paths,
            ]
            + (["--name", name] if name else []),
            check=True,
        )
    license = "LICENSE.md" if repo == "remotion-dev/skills" else "LICENSE"
    f = ROOT / "licenses" / (repo.replace("/", "-") + ".txt")
    f.parent.mkdir(exist_ok=True)
    if not f.exists():
        f.write_bytes(
            url.urlopen(
                f"https://raw.githubusercontent.com/{repo}/{sha}/{license}", timeout=60
            ).read()
        )


if __name__ == "__main__":
    with concurrent.futures.ThreadPoolExecutor(4) as workers:
        list(workers.map(install, json.loads((ROOT / "sources.json").read_text())))
    # Quote upstream one-line descriptions containing YAML delimiters.
    for f in DEST.glob("illustration-*/SKILL.md"):
        lines = f.read_text().splitlines(keepends=True)
        if lines[2].startswith("description: "):
            value = lines[2][13:].strip()
            if ": " in value and not value.startswith(('"', "'")):
                lines[2] = (
                    "description: " + json.dumps(value, ensure_ascii=False) + "\n"
                )
                f.write_text("".join(lines))
