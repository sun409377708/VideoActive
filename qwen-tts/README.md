# Qwen3-TTS 中文配音

在 Finder 里双击「中文配音.command」，输入文案，选择音色和语气。生成后会在 Finder 里选中 WAV。所有生成过程在 Mac 的 MLX 环境内完成，无需启动后台服务或配置 API 密钥。默认输出在 output 文件夹。双击启动脚本会打开终端。

在仓库根目录也可以直接运行以下命令。

```sh
./qwen-tts/qwen '体检前，为什么有些抽血项目要求空腹？'
./qwen-tts/qwen --voice vivian --style '语气轻快，停顿自然' '比如，早餐吃了片面包。'
./qwen-tts/qwen --voice uncle_fu --file 文案.txt --out 解说.wav
```

- 用 UTF-8 纯文本。换行会分段生成，长段会尽量按句号切开。医学术语、数字和单位请试听核对。
- 可选普通话音色 serena、vivian、uncle_fu。其余名称见 ./qwen-tts/qwen --help。改变 --seed 数值可试听不同版本。
- 模型权重不随仓库分发。首次使用先在本目录安装依赖，再运行 `python3 download.py`。
- 自定义输出路径相对于执行命令时的目录。已有文件不会被覆盖。
- 用于 Remotion 时，把确认好的 WAV 放进对应项目 public 文件夹，按实际录音时长调整字幕和画面，再混合配乐。

## 安装信息

使用 Python 3.12、MLX Audio 和 [MLX 社区转换的 1.7B CustomVoice 8bit](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice-8bit)，源自 [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS)。仅使用模型内置音色。模型位于 model 目录。manifest.json 记录版本、文件大小和权重校验值。

如果迁移到另一台 Apple 芯片 Mac，在本目录运行 uv venv --python 3.12 和 uv pip install -r requirements.txt 重建环境。若未复制 model，运行 python3 download.py 重新下载。部署时需要网络，日常配音使用本地文件。
