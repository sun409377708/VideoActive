import json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "qwen-tts"))
from speak import synth

d = Path(sys.argv[1])
b = json.loads((d / "brief.json").read_text())
from cache_audio import catalog, key
import shutil

hits = catalog(d.parent)
for i, s in enumerate(b["scenes"]):
    if (d / f"{i}.wav").is_file():
        continue
    hit = hits.get(key(b, s))
    if hit:
        shutil.copyfile(hit, d / f"{i}.wav")
        continue
    synth(
        s["text"],
        b["voice"],
        b["style"],
        d / f"{i}.wav",
        b["seed"] + i + s.get("take", 0) * 31,
    )
