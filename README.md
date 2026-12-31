# 对话式视频创作

在 Codex、Cursor 或 Antigravity 中说「用 local-video 做一条 30 秒科普，讲回声是怎么来的」。不需要打开网页。

1. 先看完整文案、分镜构想、相关素材与动效选项。可以改稿。详见[示例输入](examples/draft.json)与[风格目录](STYLES.md)。
2. 回复「文案可以」就采用推荐方案，也可以指定编号。Agent 写前两镜动画，交付动态样片和截图，等待确认。
3. 回复「按这版做完」后补齐其他镜头和配音，交付成片。跨客户端时带上文案编号或样片编号即可接续。

当前 Agent 按[共用 Skill](skills/local-video/SKILL.md)写稿与实现动画。MCP 提供 video_skills、find_icons、create_draft、get_draft、select_style 和 get_pitch。命令行可用 local-video skills、draft 文件、read-draft 文案编号、choose 文案编号 方案号（0 为推荐）。choose 仅建立计划。跨工具共享的是本机文件，不同步聊天记录。

重新接入时，在依赖就绪后运行 python3 install_sources.py、.venv/bin/python connect.py 和 .venv/bin/python verify.py。安装脚本使用 Codex skill-installer 和 [固定版本](sources.json)，修正上游部分插画说明的 YAML 引号。verify.py --draft 额外写入一份测试稿与两版计划。自定义动画仅通过本地 CLI 执行审阅过的源码。

- 运行 `local-video pitch 版本目录 --wait` 获取版本 ID、样片 MP4、分镜截图和全片 proposal.md。样片输入只含预览段，最多三镜。
- 运行 `local-video review 版本ID` 或 MCP get_pitch 找回同一份提案。调整时另存一版，保留原稿。
- 确认后补齐余下的 ShotN.tsx，运行 `local-video finish 版本目录 --approved 版本ID --wait`。系统检查提案与开头源码，并复用该版本的开头录音。版本 ID 是由 Agent 在用户确认后传入的参数，不是身份认证机制。

## 可选的 FrameLab 本地视频工作台

打开 [工作台](http://127.0.0.1:8741)，未启动时双击 [start.command](start.command) 或运行 `local-video web`。服务仅绑定本机，保留运行的终端窗口。Ctrl+C 可停止前台服务。

1. 点击「项目库 → 新建项目」或「AI 生成分镜」。输入主题可选 2 至 12 个镜头并通过已登录的 Codex CLI 生成，内容会发送至 Codex 并使用账户额度。已有脚本可以按行拆分，无需联网。
2. 编辑分镜，拖动调整顺序。「画面」替换当前镜头。「模板」应用整片视觉风格。自然纪实使用六幅生成的静态插画，加淡入淡出和粒子效果。「全局设置」切换画幅、字幕、标题或调整朗读风格。标题用于镜头管理，自然纪实的画面标题默认关闭。
3. 配音室可生成全片或在分镜属性中单段试听、重新配音。同文案、音色、语气、种子和 take 的段落复用已有录音。未配音的时间轴显示预估时长，合成后重新按 WAV 排列。段内字幕按字数估时。
4. ⌘ S 保存，⌘ Z 撤销，空格播放。导出后在任务记录中下载 MP4、WAV、SRT 或分镜 JSON。历史任务可编辑副本。项目删除不移除导出任务。
5. 项目保存在 projects.db 中。CLI 的 projects 和 save-project、MCP 的 list_projects 和 save_project 共用同一份数据。若旧会话还显示 9 个工具，可重新载入 MCP。更新已有项目需带上刚读取的 revision。

前端源码为 app.tsx、app.css，浏览器与渲染器共用 Composition.tsx。修改后运行 sh build.sh 并刷新浏览器。后端为 server.py，安装依赖后运行 .venv/bin/python -m uvicorn server:app --host 127.0.0.1 --port 8741。服务不要求登录，不要暴露到公网。本地任务每 3.5 秒刷新。AI 分镜默认使用 ChatGPT 桌面端内置的 Codex CLI，受登录、网络和账户额度影响。

## CLI 和 MCP

三个客户端共用同一条 `local-video` 命令、同一份 Skill 和一个本地任务目录。MCP 使用 stdio，客户端按需启动，不需要常驻服务或监听端口。配音在这台 Mac 上完成。聊天客户端仍按各自设置处理提示词与工具结果。

## 在任一客户端试用

打开新会话，发送下面的提示。已打开的应用可能需要重载 MCP。Cursor 或 Antigravity 首次使用可能提示启用本地服务或登录。

> 用 local-video 做一条竖屏科普短片，解释声音如何传播。用 Vivian 普通话配音。先给我看文案，风格你来选。

Codex 可用 `$local-video`。Cursor 和 Antigravity 可在技能菜单选 `local-video`。若技能尚未刷新，让 Agent 读取 [共用 Skill](skills/local-video/SKILL.md) 并调用 local-video MCP。下方另列底层命令，直接渲染命令会跳过聊天审稿。

## 终端

在任意目录可通过 ~/.local/bin/local-video 调用。以下示例在 video-studio 目录运行。

```sh
./local-video doctor
./local-video voices
./local-video templates
./local-video speak '为什么天空看起来是蓝色的？' --voice vivian --wait
./local-video render examples/demo.json --wait
```

去掉 --wait 会立即返回任务编号。在下列命令中用自己的编号替换 JOB_ID。

```sh
./local-video status JOB_ID
./local-video wait JOB_ID
./local-video subtitles JOB_ID
./local-video preview JOB_ID
./local-video restyle JOB_ID --template night --layout landscape --wait
```

## 制作和修改

复制 [示例](examples/demo.json) 修改。MCP 的 render_video 接受同样的对象，放在 brief 参数中。主题由客户端根据 [Skill](skills/local-video/SKILL.md) 写成分镜，Cinetic 提供设计指导。本地引擎按分镜执行，不调用云端大模型。

| 字段 | 取值 |
|---|---|
| title | 片名，最多 20 字 |
| scenes | 1 至 30 段，每段含 title（最多 16 字）、text（最多 180 字）、graphic |
| graphic | wave、orbit、pulse、clock、water、sun、check、mountain、forest、river、fern、birds、stars |
| template | cinema 自然纪实、ink 浅色或 night 深色 |
| layout | portrait 1080×1920 或 landscape 1920×1080，30 fps |
| voice | serena、vivian、uncle_fu、dylan、eric |
| style、seed | 可选语气指令和随机种子 |

每段独立生成 WAV，实测长度驱动画面。每段额外留约三分之一秒。SRT 段内按字数估时，未做逐字识别。模板默认旁白，无自动配乐。若需定制图形，可在 Composition.tsx 的 draw 和 studio.py 的 Scene.graphic 中增加对应分支。修改后重新启动客户端 MCP。用 npm run studio 预览模板，实际成片以 render 为准。

任务存于 jobs/编号/，每次新建，保留 brief.json、timeline.json、配音 WAV、SRT、视频和预览图。多客户端按锁串行执行。任务失败可查看同目录 worker.log。任务文件不会自动过期，请自行保留需要的成片和工程。preview.jpg 展示前六个场景的中间帧。

## MCP 对照

| 工具 | 用途 |
|---|---|
| doctor、list_voices、list_templates | 本机依赖、音色和分镜格式 |
| generate_speech、render_video | 异步生成配音或视频 |
| status | 查询任务，直至 done 或 failed |
| generate_subtitles、preview_video | 读取任务生成的字幕、预览与视频信息 |
| restyle | 复用现有录音换主题和画幅 |

## 维护

配音源码在本仓库的 [qwen-tts](qwen-tts/README.md)。若本机仍把 qwen-tts 放在上一级，并且那里已有模型，程序会继续用那一份。模型权重不进 Git，按 Qwen 说明下载。设计指导仍读取上一级 `.agents/skills/cinetic-studio`。本地入口使用绝对路径。依赖 Python 3.12、Node、FFmpeg、MLX、Chrome 或本机缓存的 Chrome Headless Shell。若需重新安装本目录依赖，运行 uv venv --python 3.12、uv pip install -r requirements.txt 和 npm ci。

运行 .venv/bin/python connect.py 可补齐缺少的用户配置。同名冲突时停止，修改前会在原处备份已有文件。运行 .venv/bin/python verify.py 可从四份客户端配置分别检查 MCP 握手和工具调用。

- Codex 使用 ~/.codex/config.toml 和 ~/.agents/skills/local-video。此机可用 /Applications/ChatGPT.app/Contents/Resources/codex-cli/bin/codex mcp get local-video 检查。
- Cursor 使用 ~/.cursor/mcp.json 和 ~/.cursor/skills/local-video。检查命令为 cursor-agent mcp list-tools local-video。
- Antigravity 使用 ~/.gemini/config 和旧版 ~/.gemini/antigravity 下的 mcp_config.json 与 skills/local-video。检查命令为 ~/.local/bin/agy mcp list。

卸载时仅移除以上配置内的 local-video 条目、对应技能软链接和 ~/.local/bin/local-video 软链接。不要覆盖其余服务。配音模型和原视频工程可继续独立使用。
