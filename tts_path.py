from pathlib import Path

ROOT = Path(__file__).resolve().parent


def find_tts():
    candidates = [ROOT / "qwen-tts", ROOT.parent / "qwen-tts"]
    ready = [
        path
        for path in candidates
        if (path / "speak.py").is_file()
        and (path / "model/model.safetensors").is_file()
    ]
    if ready:
        return ready[0]
    for path in candidates:
        if (path / "speak.py").is_file():
            return path
    return ROOT / "qwen-tts"


TTS = find_tts()
