from pathlib import Path
import json, wave


def key(b, s):
    return (s["text"], b["voice"], b["style"], b["seed"], s.get("take", 0))


def catalog(jobs):
    hits = {}
    for path in sorted(Path(jobs).glob("*/brief.json")):
        try:
            d = path.parent
            if json.loads((d / "status.json").read_text())["stage"] != "done":
                continue
            b = json.loads(path.read_text())
            for i, s in enumerate(b["scenes"]):
                p = d / f"{i}.wav"
                if p.exists():
                    hits[key(b, s)] = p
        except (OSError, ValueError, KeyError):
            continue
    return hits
