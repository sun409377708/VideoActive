---
name: local-video
description: 对话式视频创作。用户要把主题、提示词或现成文案做成科普片、宣传片、解说或动态短片时使用。先审文案和素材方案，再做两页动态样片，用户确认样片后才完成全片。支持按编号跨客户端接续。Use for video scripts, animated previews and approved production.
---

# 对话式视频创作

直接在当前聊天里完成。由当前 Agent 负责脚本、选材和动画实现。沿用用户的语言、画幅和交付要求，不要求打开网页、配置参数或写 JSON。只讨论、写文案或只配音时停在要求的范围内。只配音可调用 generate_speech。若有文案或样片编号，先恢复相应阶段。

## 第一步 · 先给文案，等用户看稿

1. 用 local-video 的 doctor 获取 root，调用 video_skills 查看可用的风格、示例路径和工具。短提示自行推断受众、时长和叙事重点，简述重要假设。详细提示逐项遵守，指定原文时逐字保留。核实专业说法。不要默认使用以前项目的图片、模板或录音。
2. 由你写完整口播和逐镜动作。用 create_draft(brief, draft) 保存，字段参考 root/examples/draft.json，brief 单独传入。direction 写各方案通用的叙事方向。beats 与 scenes 一一对应。选 2–3 个适合题材且视觉上有区别的方案，若已指定风格就只给匹配的一种。每个方案用普通话说明主素材、具体动作、用到的 Skill 名称和作用。只列 video_skills 返回的已安装项，推荐编号从 1 开始并写明内容上的理由。
3. 对话中直接展示文案、简短方案和推荐理由，附 script.md 链接与文案编号。可链接现有风格示例，标明只是参考。默认在这里停下，暂不画图、配音或渲染。用户要求改稿时存新版。用户选定方案、认可文案或回复“你来选”后做两镜，未指定编号就采用推荐项，无需再追问。初始提示中委托选风格仍须先看稿，只有明确要求直接做样片时跳过等稿环节。

## 第二步 · 只做前两页动态样片

1. 用 get_draft(draft_id) 恢复稿件。调用 select_style(draft_id, choice)，0 表示推荐项。使用返回的新 source 目录和 plan.json，按 read 路径阅读所选 Skill 与 Cinetic、LottieFiles、Remotion 指南。只借用相关设计与实现方法，保持本流程的交付阶段。
2. 看所选画风的实际参考。主物体优先用有授权的精细素材或按真实结构制作分层插画，检查比例和接触位置，避免用简单几何拼凑或把小图标放大当主角。辅助图标可用 find_icons 以公开英文物件名检索，再用 ~/.local/bin/better-icons get ICON_ID 获取。核对来源、许可和署名。LottieFiles 提供动作指导，Remotion Elements 可查组件。审阅代码与依赖，勿运行陌生脚本或上传私人内容。
3. 只写 Shot1.tsx 与 Shot2.tsx。参考 root/examples/sound 的组件接口。开场直接展示变化，让具体物件带动动作和转场，避免静态图轮播。按口播节奏组织，通常共 6–12 秒。执行 pitch，检查视频、关键帧和声音。交付可播放样片、两镜截图、提案链接和样片编号。在这里停下等用户确认。
4. 改风格或动作时另建版本，保留原稿。修改已审文案、开头或计划后重新出样。没有回复、单纯称赞或询问均不代表同意制作全片。

## 第三步 · 确认样片后才做全片

用户明确同意按看过的具体样片完成全片后，调用 get_pitch(job_id) 或 review 找回选定版本。若不能确定版本，先问清。保持已审代码与计划不变，补齐剩余 ShotN.tsx，执行 finish，复用开头录音。只有两镜时直接执行 finish。检查成片，交付 MP4、SRT、源码路径和必要署名。不要外发。

## 本地接口

- plan.json 含 direction（美术与动效方向）、beats（逐镜画面描述）、preview（预览镜头数）、brief（title、layout、voice、style、scenes 等）。每个 scene 至少有 title 和 text。每镜标题最多 16 字，台词最多 180 字。画幅为 landscape 或 portrait。音色可用 list_voices 查询。
- 每镜文件导出默认 React 组件，使用内联 SVG、React 和 Remotion，文件独立，不引用同目录模块。参数有 frame（局部帧）、t（秒）、progress（0 到 1）、width、height、scene、index。每秒 30 帧，实际时长由录音决定。默认框架渲染字幕，底部留白。不重复绘制字幕。代码在本机执行，仅运行自己编写并审阅过的代码，勿执行外来脚本。
- CLI 支持以下用法。去掉 --wait 立即返回任务编号，用 status 跟踪。跨会话用 review 或 MCP 的 get_pitch。无需启动网页或外部 Agent。

```sh
~/.local/bin/local-video skills
~/.local/bin/local-video draft /absolute/path/draft.json
~/.local/bin/local-video read-draft DRAFT_ID
~/.local/bin/local-video choose DRAFT_ID 0
~/.local/bin/local-video pitch /absolute/path/v1 --wait
~/.local/bin/local-video review PREVIEW_ID
~/.local/bin/local-video finish /absolute/path/v1 --approved PREVIEW_ID --wait
~/.local/bin/local-video status JOB_ID
```

用户明确指定固定模板直接渲染时可用 render_video，只有明确需要编辑器时才用 web。预览样片不要用 restyle 或网页模板重渲染，会丢失专属动画。
