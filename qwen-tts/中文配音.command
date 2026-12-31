#!/bin/zsh
cd "${0:A:h}" || exit 1
text=$(osascript -e 'text returned of (display dialog "输入中文文案，长文可使用命令行读取 TXT。" default answer "" with title "Qwen3-TTS · 本地配音" buttons {"取消", "下一步"} default button "下一步")') || exit 0
[[ -n "$text" ]] || exit 0
speaker=$(osascript -e 'choose from list {"serena · 普通话女声", "vivian · 普通话女声", "uncle_fu · 普通话男声", "dylan · 北京话", "eric · 四川话"} with title "Qwen3-TTS" with prompt "选择音色" default items {"serena · 普通话女声"}') || exit 0
[[ "$speaker" == false ]] && exit 0
voice=${speaker%% *}
style=$(osascript -e 'text returned of (display dialog "说话风格" default answer "语气亲切自然，吐字清晰，像给朋友讲科学知识一样。" with title "Qwen3-TTS" buttons {"取消", "生成配音"} default button "生成配音")') || exit 0
mkdir -p output
wav="$PWD/output/$(date +%Y%m%d-%H%M%S)-$voice.wav"
echo '正在本机生成，请稍候…'
./qwen --voice "$voice" --style "$style" --out "$wav" -- "$text" && open -R "$wav"
