"""Durable, non-executable script reviews shared by local agents."""

from pathlib import Path
import json, re, uuid, subprocess as sp
from typing import Any
from pydantic import BaseModel, ConfigDict, Field

ROOT = Path(__file__).resolve().parent
DRAFTS = ROOT / "drafts"
STYLES = {
    "flat": "现代扁平人物，适合日常生活和健康科普",
    "outlined-cartoon": "描边卡通人物，适合轻松的角色故事",
    "bold-pop": "高饱和撞色和厚轮廓，适合短视频开场",
    "flat-with-black": "大块黑色与平涂人物，适合强调姿态",
    "framed-panel": "画框式构图，适合产品和操作演示",
    "grainy-gouache": "颗粒水粉，适合动物和自然故事",
    "halftone-line": "黑白网点，适合历史和纸本解说",
    "ink-sketch": "墨线速写，适合手绘讲解",
    "isometric-mono": "单色等距场景，适合系统结构与空间关系",
    "isometric-v2": "技术剖视图，适合展示机构、部件与联动",
    "line-interior": "轻线条室内空间，适合房间与生活场景",
    "one-line": "连续线条，适合动作和形态过渡",
    "teal-spot": "青绿立体物件，适合近景道具",
    "two-colour-brush": "双色笔刷，适合活泼的角色表演",
    "vintage-emblem": "复古徽章，适合品牌和单件物品",
}
GUIDES = {
    "better-icons": "检索现成 SVG，适合小物件和辅助符号。需逐项核对来源与许可。",
    "motion-design": "LottieFiles 的节奏、缓动、动作衔接指导，不含现成动画库。",
    "remotion-elements": "检索可编辑的 React 动效组件，按需审阅来源和依赖。",
    "remotion-best-practices": "按帧实现画面，处理时间轴、字幕与渲染。",
    "cinetic-studio": "策划开场、镜头接力和叙事节奏。",
}


def skill_path(name):
    return (
        (
            ROOT.parent / ".agents/skills"
            if name == "cinetic-studio"
            else ROOT / "skills"
        )
        / name
        / "SKILL.md"
    )


def video_skills() -> dict[str, Any]:
    """List visual styles, examples and local instructions. Use before writing a creative draft."""
    desc = {**GUIDES, **{"illustration-" + k: v for k, v in STYLES.items()}}
    out = {}
    for name, note in desc.items():
        f = skill_path(name)
        row = dict(description=note, path=str(f), installed=f.is_file())
        for demo in ["preview.webp", "demo/preview.jpg", "demo/index.html"]:
            if (f.parent / demo).is_file():
                row["example"] = str(f.parent / demo)
                break
        out[name] = row
    return out


def find_icons(query: str, limit: int = 6) -> dict[str, Any]:
    """Search Better Icons online by public object name only. Returns IDs, not licensing clearance."""
    if (
        not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9 -]{0,59}", query)
        or not 1 <= limit <= 20
    ):
        raise ValueError("请输入英文物件名，返回数量限 1–20")
    r = sp.run(
        [ROOT / "node_modules/.bin/better-icons", "search", query, "--json"],
        capture_output=True,
        text=True,
        timeout=25,
        check=True,
    )
    return {
        "icons": json.loads(r.stdout)["icons"][:limit],
        "fetch": str(ROOT / "node_modules/.bin/better-icons") + " get ICON_ID",
    }


class Option(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=48)
    look: str = Field(min_length=1, max_length=450)
    motion: str = Field(min_length=1, max_length=450)
    skills: list[str] = Field(min_length=1, max_length=10)


class Draft(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    prompt: str = Field(min_length=1, max_length=8000)
    direction: str = Field(min_length=1, max_length=580)
    beats: list[str] = Field(min_length=2, max_length=30)
    options: list[Option] = Field(min_length=1, max_length=3)
    recommended: int = Field(default=1, ge=1, le=3)
    why: str = Field(min_length=1, max_length=400)


def save(draft, brief):
    data = draft.model_dump()
    if (
        draft.recommended > len(draft.options)
        or len(draft.beats) != len(brief.scenes)
        or not all(draft.beats)
    ):
        raise ValueError("请核对镜头数、每镜画面说明及推荐选项编号")
    catalog = video_skills()
    md = [
        "# " + brief.title,
        "## 解说词",
        *[s.text for s in brief.scenes],
        "## 镜头构想",
        *[f"{i + 1}. {s.title} · {draft.beats[i]}" for i, s in enumerate(brief.scenes)],
        "## 风格选择",
        draft.direction,
    ]
    for i, o in enumerate(draft.options, 1):
        md.extend([f"### {i}. {o.name}", o.look, o.motion])
        for name in o.skills:
            if name not in catalog or not catalog[name]["installed"]:
                raise ValueError("未知或未安装的素材技能 " + name)
            md.append(f"- {name} · {catalog[name]['description']}")
    md.extend(
        [
            f"推荐第 {draft.recommended} 版。{draft.why}",
            "可以改文案、点选风格，或回复“文案可以，风格你定”。下一步只做前两镜。",
        ]
    )
    d = DRAFTS / uuid.uuid4().hex[:16]
    d.mkdir(parents=True, mode=0o700)
    data["brief"] = brief.model_dump()
    (d / "draft.json").write_text(json.dumps(data, ensure_ascii=False, indent=2))
    (d / "script.md").write_text("\n\n".join(md) + "\n")
    return get_draft(d.name)


def get_draft(draft_id: str) -> dict[str, Any]:
    """Resume a script review by its 16-character ID, including previous style choices."""
    d = DRAFTS / draft_id
    if not re.fullmatch("[a-f0-9]{16}", draft_id) or not (d / "draft.json").is_file():
        raise ValueError("未找到文案编号")
    return dict(
        draft_id=d.name,
        script=str(d / "script.md"),
        draft=json.loads((d / "draft.json").read_text()),
        versions=[str(p.parent) for p in sorted(d.glob("v*/plan.json"))],
    )


def select_style(draft_id: str, choice: int = 0) -> dict[str, Any]:
    """After text review choose a 1-based style, or 0 for the agent's recommendation. Prepare two shots only."""
    data = get_draft(draft_id)["draft"]
    i = choice or data["recommended"]
    if not 1 <= i <= len(data["options"]):
        raise ValueError("没有该方案编号")
    o = data["options"][i - 1]
    d = DRAFTS / draft_id / ("v" + uuid.uuid4().hex[:8])
    d.mkdir()
    heading = "\n\n".join(
        [data["direction"], o["name"], o["look"], o["motion"], " · ".join(o["skills"])]
    )
    plan = dict(brief=data["brief"], preview=2, beats=data["beats"], direction=heading)
    (d / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=2))
    return dict(
        source=str(d),
        choice=i,
        option=o,
        read=[
            str(skill_path(k))
            for k in dict.fromkeys(
                o["skills"]
                + ["cinetic-studio", "motion-design", "remotion-best-practices"]
            )
        ],
        next="只写 Shot1.tsx 和 Shot2.tsx，检查后执行 local-video pitch 并等待用户确认。",
    )
