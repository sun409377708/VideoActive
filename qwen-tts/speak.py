"""Offline Qwen3-TTS, Apple Silicon / MLX."""
import argparse, datetime, functools, os, re, time, wave
from pathlib import Path
os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1", TOKENIZERS_PARALLELISM="false")
ROOT = Path(__file__).resolve().parent
SPEAKERS = ('serena','vivian','uncle_fu','ryan','aiden','ono_anna','sohee','eric','dylan')
STYLE = '请用清晰自然的普通话，像给朋友讲科学知识一样，语气温和，有轻微的抑扬顿挫，语速适中。'

@functools.lru_cache(maxsize=1)
def engine():
    from mlx_audio.tts.utils import load_model
    return load_model(str(ROOT/'model'))

def chunks(text):
    for line in text.strip().splitlines():
        buf = ''
        for sentence in re.split(r'(?<=[。！？!?；])',line.strip()):
            if buf and len(buf)+len(sentence)>110:
                yield buf
                buf=''
            buf += sentence
            while len(buf)>140:
                cut=max(buf.rfind('，',60,120)+1,0) or 110
                yield buf[:cut]
                buf=buf[cut:]
        if buf.strip(): yield buf.strip()

def synth(text,voice='serena',style=STYLE,out=None,seed=42):
    import numpy as np
    import mlx.core as mx
    lines=list(chunks(text))
    if not lines or voice not in SPEAKERS: raise ValueError('请检查文案和音色')
    target = Path(out).expanduser() if out else ROOT/'output'/(datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')+'-'+voice+'.wav')
    if target.suffix.lower()!='.wav' or target.exists(): raise ValueError('请使用未占用的 .wav 文件名')
    target.parent.mkdir(parents=True,exist_ok=True)
    start=time.monotonic()
    model=engine()
    mx.random.seed(seed)
    pieces=[]
    for line in lines:
        for result in model.generate_custom_voice(text=line,speaker=voice,language='chinese',instruct=style or None,temperature=.75,max_tokens=max(120,len(line)*7)):
            a=np.asarray(result.audio,dtype=np.float32).reshape(-1)
            if not len(a) or not np.isfinite(a).all() or np.max(np.abs(a))<.001: raise RuntimeError('输出音频异常')
            sr=int(result.sample_rate)
            if pieces: pieces.append(np.zeros(int(.16*sr),dtype=np.float32))
            pieces.append(a)
    data=np.concatenate(pieces)
    data*=.91/np.max(np.abs(data))
    with target.open('xb') as handle, wave.open(handle,'wb') as f:
        f.setparams((1,2,sr,0,'NONE','not compressed'))
        f.writeframes((data*32767).astype('<i2').tobytes())
    print(f'{target}  {len(data)/sr:.2f}s / {sr}Hz  耗时 {time.monotonic()-start:.2f}s',flush=True)
    return target

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('text',nargs='?')
    p.add_argument('--file',type=Path)
    p.add_argument('--voice',choices=SPEAKERS,default='serena')
    p.add_argument('--style',default=STYLE)
    p.add_argument('--out')
    p.add_argument('--seed',type=int,default=42)
    a=p.parse_args()
    if not (a.text or a.file): p.error('请输入文案或 --file 文件路径')
    synth(a.file.read_text(encoding='utf-8') if a.file else a.text,a.voice,a.style,a.out,a.seed)
