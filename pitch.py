"""Local, agent-authored storyboard previews. Never accept executable files over MCP."""

import hashlib, json, shutil
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict


class Plan(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    direction: str = Field(min_length=1, max_length=2500)
    beats: list[str] = Field(min_length=1, max_length=30)
    preview: int = Field(default=2, ge=1, le=3)
    brief: dict


def load(path, brief_type):
    plan = Plan.model_validate_json(path.read_text())
    b = brief_type.model_validate(plan.brief)
    if (
        plan.preview > len(b.scenes)
        or len(plan.beats) != len(b.scenes)
        or not all(x.strip() for x in plan.beats)
    ):
        raise ValueError("每个镜头需有画面说明，样片不能超过全片镜头数。")
    plan.brief = b.model_dump()
    return plan, b


def signature(d, n):
    h = hashlib.sha256()
    for p in [d / "plan.json", d / "entry.tsx"] + [
        d / f"Shot{i + 1}.tsx" for i in range(n)
    ]:
        h.update(p.read_bytes())
    return h.hexdigest()


def prepare(d, plan, src, approved=None):
    n = len(plan.brief["scenes"]) if approved else plan.preview
    (d / "plan.json").write_text(
        json.dumps(plan.model_dump(), ensure_ascii=False, indent=2)
    )
    imports = []
    names = []
    for i in range(1, n + 1):
        fname = f"Shot{i}.tsx"
        origin = approved if approved and i <= plan.preview else src
        shutil.copyfile(origin / fname, d / fname)
        imports.append(f'import Shot{i} from "./Shot{i}";')
        names.append(f"Shot{i}")
    entry = (
        Path(__file__)
        .with_name("PitchEntry.tsx")
        .read_text()
        .replace("// IMPORTS", "\n".join(imports))
        .replace("/* SHOTS */", ",".join(names))
    )
    (d / "entry.tsx").write_text(entry)
    md = [
        "# " + plan.brief["title"],
        plan.direction,
        f"开头 {plan.preview} 镜供审阅。其余镜头仅列文案与构想。"
        if not approved
        else "依据已确认样片 " + approved.name + " 制作。",
    ]
    for i, (s, beat) in enumerate(zip(plan.brief["scenes"], plan.beats), 1):
        md.extend([f"## {i:02}  {s['title']}", s["text"], "画面｜" + beat])
    (d / "proposal.md").write_text("\n\n".join(md) + "\n")
    (d / "review.json").write_text(
        json.dumps(
            dict(
                source=str(src),
                approved_preview=approved.name if approved else None,
                signature=signature(d, plan.preview),
            ),
            ensure_ascii=False,
        )
    )


def verify(d):
    meta = json.loads((d / "review.json").read_text())
    plan = json.loads((d / "plan.json").read_text())
    if meta["approved_preview"] or signature(d, plan["preview"]) != meta["signature"]:
        raise ValueError("需要未经修改的样片版本，请重新提交样片。")
