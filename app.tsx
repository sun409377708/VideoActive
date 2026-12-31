import React, {
  useState as state,
  useEffect as effect,
  useRef as ref,
  useMemo as memo,
} from "react";
import { createRoot } from "react-dom/client";
import { Player } from "@remotion/player";
import { Sequence, Html5Audio } from "remotion";
import { Video, landscapes, landscapeStyle, draw } from "./Composition";
import {
  Clapperboard,
  Images,
  LayoutTemplate,
  Mic,
  Settings,
  FolderOpen,
  ChevronDown,
  Undo2,
  Redo2,
  Upload,
  CloudCheck,
  Plus,
  Trash2,
  Copy,
  Volume2,
  VolumeX,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize,
  Captions,
  Film,
  AudioLines,
  ZoomIn,
  ZoomOut,
  Monitor,
  Smartphone,
  Check,
  RefreshCw,
  Sparkles,
  X,
  LoaderCircle,
  Download,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  Save,
  Expand,
  SquarePlay,
  EyeOff,
  Image,
  Minimize,
  History,
  Scan,
} from "lucide-react";
import "./app.css";
const api = async (path, data?, method?) => {
  const res = await fetch("/api/" + path, {
    method: method || (data ? "POST" : "GET"),
    headers: { "x-studio": "local", "Content-Type": "application/json" },
    body: data ? JSON.stringify(data) : undefined,
  });
  const out = await res.json().catch(() => null);
  if (!res.ok) throw Error(out?.detail || "请检查本地服务");
  return out;
};
const arts = {
  mountain: "雪山",
  forest: "晨雾",
  river: "河谷",
  fern: "露珠",
  birds: "飞鸟",
  stars: "星空",
  wave: "声波",
  orbit: "涟漪",
  pulse: "心跳",
  sun: "阳光",
  clock: "时钟",
  water: "水滴",
  check: "完成",
};
const themes = { cinema: "自然纪实", ink: "浅色插画", night: "深色动效" };
const names = {
  serena: "Serena",
  vivian: "Vivian",
  uncle_fu: "Uncle Fu",
  dylan: "Dylan",
  eric: "Eric",
};
const stages = {
  done: "已完成",
  rendering: "渲染中",
  narrating: "生成配音",
  queued: "等待中",
  finishing: "合成中",
  failed: "失败",
};
const pad = (n) => ("0" + n).slice(-2);
const tm = (f, full = false) =>
  pad(Math.floor(f / 1800)) +
  ":" +
  pad(Math.floor(f / 30) % 60) +
  (full ? ":" + pad(f % 30) : "");
const seconds = (f) => (f / 30).toFixed(1) + "s";
const media = (j, x) => "/media/" + j.job_id + "/" + x;
const fresh = (i = 0, theme = "cinema") => ({
  title: "新分镜",
  text: "",
  graphic: (theme == "cinema"
    ? landscapes
    : ["wave", "orbit", "pulse", "sun", "clock", "water", "check"])[
    i % (theme == "cinema" ? 6 : 7)
  ],
});
const make = (title = "未命名项目", template = "cinema") => ({
  title,
  template,
  layout: "landscape",
  voice: "serena",
  style: "语气自然亲切，吐字清晰，语速适中。",
  seed: 42,
  scenes: [fresh(0, template)],
  subtitles: true,
  chapterTitles: false,
});
function Icon({ icon: I, label, onClick, active = false, ...props }: any) {
  return (
    <button
      className={"icon " + (active ? "active" : "")}
      title={label}
      aria-label={label}
      onClick={onClick}
      {...props}
    >
      <I size={17} />
    </button>
  );
}
function Thumb({ art, theme = "cinema" }) {
  return (
    <span className={"thumb " + theme}>
      {landscapes.includes(art) ? (
        <img
          draggable={false}
          src="/public/wild.png"
          style={{
            ...landscapeStyle(art),
            "--offsetX": landscapes.indexOf(art) % 2 ? "-75%" : "-25%",
            "--offsetY":
              (-(Math.floor(landscapes.indexOf(art) / 2) + 0.5) * 100) / 3 +
              "%",
          }}
        />
      ) : (
        <svg className="glyph" viewBox="-530 -375 1060 750">
          {draw(
            art,
            1,
            theme === "night" ? "#a395ff" : "#fc7653",
            theme === "night" ? "#2bc8bc" : "#09888b",
            theme === "night" ? "#fff" : "#153955",
          )}
        </svg>
      )}
    </span>
  );
}
function Select({ value, items, change, icon: I }: any) {
  return (
    <div className="sel">
      {I && <I size={15} />}
      <select value={value} onChange={(e) => change(e.target.value)}>
        {Object.keys(items).map((k) => (
          <option value={k} key={k}>
            {items[k]}
          </option>
        ))}
      </select>
      <ChevronDown size={14} />
    </div>
  );
}
function Switch({ value, change }) {
  return (
    <button
      role="switch"
      aria-checked={value}
      className={"switch " + (value ? "on" : "")}
      onClick={() => change(!value)}
    >
      <i />
    </button>
  );
}
function Preview(p) {
  return (
    <>
      <Video {...p} />
      {p.scenes.map(
        (s, i) =>
          s.sound && (
            <Sequence
              key={i}
              from={s.start + 4}
              durationInFrames={s.frames - 4}
            >
              <Html5Audio src={s.sound.url} />
            </Sequence>
          ),
      )}
    </>
  );
}
function Wave({ peaks }) {
  return (
    <svg
      preserveAspectRatio="none"
      viewBox="0 0 288 44"
      width="100%"
      height="100%"
    >
      {peaks.slice(0, 96).map((v, i) => (
        <rect
          key={i}
          x={3 * i}
          width="2"
          rx="1"
          y={22 - Math.max(1, v * 0.23)}
          height={Math.max(2, v * 0.46)}
        />
      ))}
    </svg>
  );
}
const textKey = (p, s) =>
  JSON.stringify([s.text.trim(), p.voice, p.style.trim(), p.seed, s.take || 0]);
function timeline(p, cache) {
  let frames = 0;
  const scenes = p.scenes.map((s, i) => {
    const sound = cache[textKey(p, s)],
      count =
        sound?.frames || Math.max(65, Math.ceil(s.text.length * 6.3) + 10),
      start = frames;
    frames += count;
    let pos = 0;
    const cues = (
      s.text
        .replace(/\n/g, " ")
        .match(/.{1,16}(?:[，。！？；、]|$)|.{1,16}/g) || []
    ).map((text) => {
      let a = start + 4 + Math.round(((count - 10) * pos) / s.text.length);
      pos += text.length;
      return {
        text,
        start: a,
        end: start + 4 + Math.round(((count - 10) * pos) / s.text.length),
      };
    });
    return { ...s, frames: count, start, cues, sound };
  });
  return { ...p, scenes, frames, image: "/public/wild.png" };
}
const sample = new Audio();
function App() {
  const [info, setInfo] = state<any>({ items: [], voices: {} }),
    [jobs, setJobs] = state<any[]>([]),
    [project, setProject] = state<any>({ id: "", revision: 0 }),
    [b, B] = state<any>(make()),
    [hist, H] = state<any[]>([]),
    [future, F] = state<any[]>([]),
    [saved, setSaved] = state(""),
    [modal, M] = state(""),
    [panel, P] = state("分镜"),
    [tab, T] = state(0),
    [at, A] = state(0),
    [f, frame] = state(0),
    [playing, play] = state(false),
    [mute, muteSet] = state(false),
    [cache, C] = state({}),
    [msg, toast] = state(""),
    [zoom, Z] = state(1),
    [loading, L] = state(false),
    [creating, create] = state(false),
    [topic, topicSet] = state(""),
    [count, N] = state(5),
    [mode, modeSet] = state("ink"),
    [watch, W] = state(""),
    [clip, clipSet] = state<any>(null),
    [drag, D] = state(-1),
    [focusMode, focusSet] = state(false),
    [err, E] = state(""),
    [speed, setSpeed] = state(1);
  const player = ref<any>(null),
    past = ref<any>(null),
    list = ref<any>(null),
    scroll = ref<any>(null),
    main = ref<any>(null),
    last = ref(0);
  const tl = memo(() => timeline(b, cache), [b, cache]),
    idx = Math.min(at, b.scenes.length - 1),
    cur = tl.scenes[idx],
    wide = b.layout == "landscape",
    sub = b.subtitles !== false;
  const allSound = tl.scenes.every((x) => x.sound),
    running = jobs.filter((j) => !["done", "failed"].includes(j.stage)),
    dirty = saved !== JSON.stringify(b),
    current = jobs.find((j) => j.job_id === watch);
  const safe =
    (fn) =>
    async (...args) => {
      try {
        return await fn(...args);
      } catch (e) {
        toast(e.message || "操作失败");
      }
    };
  const refresh = async () => {
    const data = await api("projects");
    setInfo(data);
    return data;
  };
  const reload = async () => {
    const j = await api("jobs");
    setJobs(j);
    return j;
  };
  const audio = async (p) => {
    const u = p.scenes.filter((s) => s.title.trim() && s.text.trim());
    if (!u.length) return;
    const x = await api("audio", {
      ...p,
      title: p.title.trim() || "草稿",
      scenes: u,
    });
    const add = {};
    x.forEach((v, i) => {
      if (v) add[textKey(p, u[i])] = v;
    });
    C((prev) => ({ ...prev, ...add }));
  };
  function open(q, asNew = false) {
    sample.pause();
    player.current?.pause();
    player.current?.seekTo(0);
    frame(0);
    play(false);
    A(0);
    H([]);
    F([]);
    T(0);
    P("分镜");
    M("");
    W("");
    Z(1);
    setProject(asNew ? { id: "", revision: 0 } : q);
    B(q.brief);
    setSaved(asNew ? "" : JSON.stringify(q.brief));
    safe(audio)(q.brief);
  }
  effect(() => {
    safe(async () => {
      const data = await refresh();
      let initial =
        data.items.find((q) => q.id === localStorage.lastProject) ||
        data.items[0];
      if (initial) open(initial);
      else open({ brief: make() }, true);
      await reload();
    })();
    const timer = setInterval(() => safe(reload)(), 3500);
    return () => clearInterval(timer);
  }, []);
  effect(() => {
    if (!msg) return;
    const id = setTimeout(() => toast(""), 4200);
    return () => clearTimeout(id);
  }, [msg]);
  effect(() => {
    if (current?.stage === "done") {
      safe(audio)(current.brief);
      if (!current.assets.includes("video.mp4")) {
        toast("配音已生成");
        W("");
        if (current.brief.scenes.length === 1) {
          player.current?.pause();
          sample.src = media(current, "voice.wav");
          sample.play().catch(() => {});
        }
      }
    } else if (current?.stage === "failed") {
      toast("生成失败，请检查任务记录");
      W("");
    }
  }, [current?.stage, watch]);
  effect(() => {
    const fn = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", fn);
    return () => window.removeEventListener("beforeunload", fn);
  }, [dirty]);
  function change(patch, merge = false) {
    const now = Date.now();
    if (!merge || now - last.current > 650) H((old) => [...old.slice(-49), b]);
    last.current = merge ? now : 0;
    F([]);
    B({ ...b, ...patch });
  }
  function edit(patch, merge = false) {
    change(
      { scenes: b.scenes.map((s, i) => (i === idx ? { ...s, ...patch } : s)) },
      merge,
    );
  }
  function seek(k) {
    player.current?.pause();
    k = Math.max(0, Math.min(k, tl.frames - 1));
    player.current?.seekTo(k);
    frame(k);
    A(
      Math.max(
        0,
        tl.scenes.findIndex((s) => k < s.start + s.frames),
      ),
    );
  }
  function select(i) {
    seek(tl.scenes[i].start + Math.min(24, tl.scenes[i].frames - 1));
  }
  function replace(sc, i) {
    if (!sc.length || sc.length > 30)
      return toast("每个项目支持 1 至 30 个分镜");
    player.current?.pause();
    change({ scenes: sc });
    A(i);
    const k = timeline({ ...b, scenes: sc }, cache).scenes[i].start + 8;
    frame(k);
    requestAnimationFrame(() => player.current?.seekTo(k));
    T(0);
  }
  function insert(copy = false) {
    const sc = [...b.scenes];
    const i = copy ? idx + 1 : sc.length;
    sc.splice(i, 0, copy ? { ...sc[idx] } : fresh(i, b.template));
    replace(sc, i);
    P("分镜");
  }
  function move(i, j) {
    if (i < 0 || i === j || j < 0 || j >= b.scenes.length) return;
    const sc = [...b.scenes];
    sc.splice(j, 0, ...sc.splice(i, 1));
    replace(sc, j);
  }
  function undo(back = true) {
    const a = back ? hist : future;
    if (!a.length) return;
    (back ? H : F)(a.slice(0, -1));
    (back ? F : H)((old) => [...old, b]);
    B(a.at(-1));
    last.current = 0;
    seek(0);
  }
  effect(() => {
    const el = player.current;
    if (!el) return;
    const fn = (e) => {
      const k = e.detail.frame;
      frame(k);
      let i = tl.scenes.findIndex((s) => k < s.start + s.frames);
      if (i >= 0) A(i);
      if (scroll.current && el.isPlaying()) {
        const x = (scroll.current.scrollWidth * k) / tl.frames;
        if (
          x > scroll.current.scrollLeft + scroll.current.clientWidth ||
          x < scroll.current.scrollLeft
        )
          scroll.current.scrollLeft = x;
      }
    };
    const yes = () => {
        sample.pause();
        play(true);
      },
      no = () => play(false);
    const listeners = { frameupdate: fn, play: yes, pause: no, ended: no };
    for (const n in listeners) el.addEventListener(n, listeners[n]);
    return () => {
      for (const n in listeners) el.removeEventListener(n, listeners[n]);
    };
  }, [tl, info.engine?.ready]);
  effect(() => {
    list.current?.children[idx]?.scrollIntoView({ block: "nearest" });
  }, [idx, panel]);
  effect(() => {
    if (f >= tl.frames) seek(tl.frames - 1);
  }, [tl.frames]);
  effect(() => {
    if (modal) {
      player.current?.pause();
      E("");
    }
    return () => sample.pause();
  }, [modal]);
  function validate(p = b) {
    if (
      !p.title.trim() ||
      p.scenes.some((s) => !s.text.trim() || !s.title.trim())
    )
      throw Error("请先填写标题和每个分镜的解说文案");
  }
  async function save(asNew = false, p = b) {
    validate(p);
    const id = asNew ? "" : project.id;
    const q = await api(
      "projects?id=" + id + "&revision=" + (id ? project.revision : 0),
      p,
    );
    setProject(q);
    localStorage.lastProject = q.id;
    setSaved(JSON.stringify(p));
    await refresh();
    return q;
  }
  async function run(speech = false, one = false, p = b) {
    if (loading) return;
    L(true);
    try {
      let draft = one ? { ...p, scenes: [p.scenes[idx]] } : p;
      validate(draft);
      if (!one && dirty && p === b) await save();
      const j = await api("render?speech=" + speech, draft);
      W(j.job_id);
      await reload();
      if (!speech) M("任务记录");
      else toast("配音任务已加入队列");
    } finally {
      L(false);
    }
  }
  async function startNew(ai) {
    if (!topic.trim()) return E("请输入主题或文案");
    create(true);
    E("");
    try {
      let draft = make(topic.trim().split("\n")[0].slice(0, 20), mode);
      if (ai) {
        const result = await api("story", { topic, count, template: mode });
        draft = { ...draft, title: result.title, scenes: result.scenes };
      } else {
        const lines = topic
          .trim()
          .split(/\n+/)
          .map((x) => x.trim())
          .filter(Boolean);
        if (lines.length > 30 || lines.some((x) => x.length > 180))
          throw Error("最多 30 段，每段最多 180 字");
        draft.scenes = lines.map((text, i) => ({
          ...fresh(i, mode),
          title: text.slice(0, 12),
          text,
        }));
      }
      const q = await save(true, draft);
      open(q);
    } catch (e) {
      E(e.message);
    } finally {
      create(false);
    }
  }
  function canLeave() {
    return !dirty || confirm("当前改动尚未保存，确定离开吗？");
  }
  function show(n) {
    if (n === "任务记录") safe(reload)();
    if (n === "项目库") {
      safe(refresh)();
    }
    if (n === "新建项目") {
      if (!canLeave()) return;
      topicSet("");
    }
    M(n);
  }
  function theme(k) {
    change({
      template: k,
      scenes: b.scenes.map((s, i) => ({
        ...s,
        graphic:
          (k === "cinema") === landscapes.includes(s.graphic)
            ? s.graphic
            : fresh(i, k).graphic,
      })),
    });
  }
  effect(() => {
    const key = (e) => {
      if (e.key === "Escape") {
        if (!creating) M("");
        focusSet(false);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "s") {
        e.preventDefault();
        safe(() => save().then(() => toast("已保存")))();
        return;
      }
      if (modal || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.code === "Space") {
        e.preventDefault();
        player.current?.toggle();
      }
      if (e.key === "ArrowRight") seek(f + 1);
      if (e.key === "ArrowLeft") seek(f - 1);
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        undo(!e.shiftKey);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const menus: any[] = [
    ["项目库", FolderOpen],
    ["分镜", Clapperboard],
    ["画面", Images],
    ["配音", Mic],
    ["模板", LayoutTemplate],
  ];
  const voiceBox = (
    <>
      <label>配音音色</label>
      <div className="row">
        <Select
          icon={AudioLines}
          items={Object.fromEntries(
            Object.entries(names).map(([k, v]) => [
              k,
              v + " · " + (info.voices[k] || ""),
            ]),
          )}
          value={b.voice}
          change={(voice) => {
            change({ voice });
            safe(audio)({ ...b, voice });
          }}
        />
        <button
          className="square"
          title="试听当前分镜"
          disabled={!cur.text || loading}
          onClick={safe(async () => {
            if (cur.sound) {
              player.current.pause();
              sample.src = cur.sound.url;
              await sample.play();
            } else await run(true, true);
          })}
        >
          <Play size={15} fill="currentColor" />
        </button>
      </div>
    </>
  );
  const ratio = (
    <Select
      icon={wide ? Monitor : Smartphone}
      items={{ landscape: "16:9", portrait: "9:16" }}
      value={b.layout}
      change={(layout) => change({ layout })}
    />
  );
  const nav = (n) => {
    if (n === "项目库") show(n);
    else P(n);
  };
  const voiceBusy =
    current &&
    running.some((j) => j.job_id === watch) &&
    current.stage !== "rendering";
  const timeStep = Math.max(1, Math.ceil(tl.frames / 30 / 11 / zoom));
  effect(() => {
    if (!b.style.trim() || allSound || !cur.text.trim()) return;
    const id = setTimeout(() => safe(audio)(b), 650);
    return () => clearTimeout(id);
  }, [b]);
  return (
    <div className={"workspace " + (focusMode ? "focus" : "")}>
      <header>
        <div className="brand">
          <svg width="32" height="32" viewBox="0 0 34 34">
            <path fill="#9976ff" d="M3 5Q3 2 6 2H32L26 11H3Z" />
            <path fill="#bca6ff" d="M3 14H24L18 23H3Z" />
            <path fill="#8461f6" d="M3 26H16L9 33H3Z" />
          </svg>
          FrameLab
        </div>
        <i className="divider" />
        <button className="projectname" onClick={() => show("项目库")}>
          {b.title || "未命名项目"}
          <ChevronDown />
        </button>
        <button
          className="saved"
          onClick={safe(async () => {
            await save();
            toast("项目已保存");
          })}
        >
          {dirty ? <Save /> : <CloudCheck />}
          {dirty ? "保存项目" : "已保存"}
        </button>
        <div className="grow" />
        <Icon
          icon={Undo2}
          label="撤销"
          disabled={!hist.length}
          onClick={() => undo()}
        />
        <Icon
          icon={Redo2}
          label="重做"
          disabled={!future.length}
          onClick={() => undo(false)}
        />
        <i className="divider" />
        <button onClick={() => show("任务记录")}>
          <History />
          任务记录{running.length > 0 && <b>{running.length}</b>}
        </button>
        <button className="primary" onClick={() => show("导出视频")}>
          <Upload />
          导出视频
        </button>
      </header>
      <div className="middle">
        <nav>
          {menus.map(([n, I]) => (
            <button
              key={n}
              className={panel === n ? "picked" : ""}
              onClick={() => nav(n)}
            >
              <I />
              {n}
            </button>
          ))}
          <span className="grow" />
          <button onClick={() => show("系统设置")}>
            <Settings />
            设置
          </button>
        </nav>
        <aside>
          <div className="heading">
            {panel === "分镜"
              ? "分镜列表"
              : panel === "画面"
                ? "画面素材"
                : panel === "配音"
                  ? "配音室"
                  : "视频模板"}
            {panel === "分镜" && <small>{b.scenes.length}</small>}
            <span className="grow" />
            {panel === "分镜" && (
              <Icon label="添加分镜" icon={Plus} onClick={() => insert()} />
            )}
          </div>
          {panel === "分镜" ? (
            <>
              <div ref={list} className="shots">
                {tl.scenes.map((s, i) => (
                  <button
                    key={i}
                    draggable
                    onDragStart={() => D(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      move(drag, i);
                      D(-1);
                    }}
                    className={"shot " + (idx === i ? "chosen" : "")}
                    onClick={() => select(i)}
                  >
                    <span className="no">{pad(i + 1)}</span>
                    <Thumb art={s.graphic} theme={b.template} />
                    <span className="desc">
                      <strong>{s.title || "未命名"}</strong>
                      <small>
                        {!s.sound && "约 "}
                        {seconds(s.frames)}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
              <button className="addshot" onClick={() => insert()}>
                <Plus />
                添加分镜
              </button>
              <div className="grow" />
              <button className="ai" onClick={() => show("新建项目")}>
                <Sparkles />
                AI 生成分镜
              </button>
            </>
          ) : (
            <div className="sidebody">
              {panel === "画面" && (
                <div className="artgrid">
                  {Object.entries(arts).map(([id, n]) => (
                    <button
                      key={id}
                      className={cur.graphic === id ? "picked" : ""}
                      onClick={() => edit({ graphic: id })}
                    >
                      <Thumb art={id} theme={b.template} />
                      {n}
                    </button>
                  ))}
                </div>
              )}
              {panel === "配音" && (
                <>
                  {voiceBox}
                  <label>全片语气</label>
                  <textarea
                    rows={5}
                    maxLength={180}
                    value={b.style}
                    onChange={(e) => change({ style: e.target.value }, true)}
                  />
                  <button
                    className="primary stretch"
                    disabled={loading || voiceBusy}
                    onClick={safe(() => run(true))}
                  >
                    <AudioLines />
                    生成全片配音
                  </button>
                  <p>
                    修改文案后，仅合成缺少的片段。更换音色或语气会应用到所有分镜。
                  </p>
                </>
              )}
              {panel === "模板" &&
                Object.entries(themes).map(([id, n]) => (
                  <button
                    key={id}
                    className={
                      "template " + (b.template === id ? "picked" : "")
                    }
                    onClick={() => theme(id)}
                  >
                    <Thumb
                      art={id === "cinema" ? "mountain" : "wave"}
                      theme={id}
                    />
                    {n}
                    {id === b.template && <Check />}
                  </button>
                ))}
            </div>
          )}
        </aside>
        <main ref={main}>
          <div className="canvasTop">
            <span>画面预览</span>
            <div className="grow" />
            {ratio}
            <i className="divider" />
            <Icon
              icon={focusMode ? Minimize : Expand}
              label="切换专注模式"
              onClick={() => focusSet(!focusMode)}
            />
          </div>
          <div className="canvas">
            <div className={"player " + (wide ? "wide" : "tall")}>
              <Player
                ref={player}
                component={Preview}
                inputProps={tl}
                fps={30}
                durationInFrames={tl.frames}
                compositionWidth={wide ? 1920 : 1080}
                compositionHeight={wide ? 1080 : 1920}
                style={{ width: "100%", height: "100%" }}
                playbackRate={speed}
                numberOfSharedAudioTags={4}
                controls={false}
                clickToPlay
                moveToBeginningWhenEnded
              />
            </div>
          </div>
          <div className="transport">
            <span className="time">
              <em>{tm(f, true)}</em> / {tm(tl.frames, true)}
            </span>
            <div className="control">
              <Icon
                icon={SkipBack}
                label="上一镜"
                onClick={() => select(Math.max(0, idx - 1))}
              />
              <button
                className="play"
                title="播放 / 暂停"
                onClick={() => player.current.toggle()}
              >
                {playing ? (
                  <Pause fill="currentColor" />
                ) : (
                  <Play fill="currentColor" />
                )}
              </button>
              <Icon
                icon={SkipForward}
                label="下一镜"
                onClick={() => select(Math.min(idx + 1, b.scenes.length - 1))}
              />
            </div>
            <span className="grow" />
            <button
              onClick={() =>
                setSpeed(
                  speed === 1
                    ? 1.5
                    : speed === 1.5
                      ? 2
                      : speed === 2
                        ? 0.75
                        : 1,
                )
              }
            >
              {speed}×
            </button>
            <Icon
              icon={mute ? VolumeX : Volume2}
              label="切换静音"
              onClick={() => {
                mute ? player.current.unmute() : player.current.mute();
                muteSet(!mute);
              }}
            />
            <Icon
              icon={Maximize}
              label="全屏预览"
              onClick={() => player.current.requestFullscreen()}
            />
          </div>
        </main>
        <section className="inspector">
          <div className="tabs">
            {["分镜属性", "全局设置"].map((v, i) => (
              <button
                key={i}
                className={i === tab ? "selected" : ""}
                onClick={() => T(i)}
              >
                {v}
              </button>
            ))}
          </div>
          <div className="form">
            {tab === 0 ? (
              <>
                <div className="row subhead">
                  <b>分镜 {pad(idx + 1)}</b>
                  <span className="grow" />
                  <Icon
                    label="前移"
                    icon={ArrowUp}
                    disabled={!idx}
                    onClick={() => move(idx, idx - 1)}
                  />
                  <Icon
                    label="后移"
                    icon={ArrowDown}
                    disabled={idx === b.scenes.length - 1}
                    onClick={() => move(idx, idx + 1)}
                  />
                  <Icon
                    label="复制分镜"
                    icon={Copy}
                    onClick={() => insert(true)}
                  />
                  <Icon
                    label="删除分镜"
                    icon={Trash2}
                    disabled={b.scenes.length === 1}
                    onClick={() =>
                      replace(
                        b.scenes.filter((_, i) => i !== idx),
                        Math.max(0, idx - 1),
                      )
                    }
                  />
                </div>
                <label>分镜标题</label>
                <input
                  value={cur.title}
                  maxLength={16}
                  onChange={(e) => edit({ title: e.target.value }, true)}
                />
                <label>画面素材</label>
                <Select
                  icon={Image}
                  value={cur.graphic}
                  items={arts}
                  change={(graphic) => edit({ graphic })}
                />
                <label>
                  解说文案
                  <span className="grow" />
                  <small>{cur.text.length} / 180</small>
                </label>
                <textarea
                  rows={4}
                  placeholder="输入本段解说…"
                  value={cur.text}
                  maxLength={180}
                  onChange={(e) => edit({ text: e.target.value }, true)}
                />
                {voiceBox}
                <button
                  className="tinted"
                  disabled={
                    loading ||
                    voiceBusy ||
                    !cur.title.trim() ||
                    !cur.text.trim()
                  }
                  onClick={safe(async () => {
                    if (cur.sound) {
                      const take = (cur.take || 0) + 1;
                      edit({ take });
                      await run(true, true, {
                        ...b,
                        scenes: b.scenes.map((s, i) =>
                          i === idx ? { ...s, take } : s,
                        ),
                      });
                    } else await run(true, true);
                  })}
                >
                  {voiceBusy ? (
                    <LoaderCircle className="spin" />
                  ) : (
                    <AudioLines />
                  )}
                  {voiceBusy
                    ? "生成中…"
                    : cur.sound
                      ? "重新生成配音"
                      : "生成分镜配音"}
                </button>
              </>
            ) : (
              <>
                <label>项目名称</label>
                <input
                  value={b.title}
                  onChange={(e) => change({ title: e.target.value }, true)}
                  maxLength={20}
                />
                <label>画幅比例</label>
                {ratio}
                <label>视觉模板</label>
                <Select items={themes} value={b.template} change={theme} />
                <div className="row switchrow">
                  显示字幕
                  <span className="grow" />
                  <Switch
                    value={sub}
                    change={(subtitles) => change({ subtitles })}
                  />
                </div>
                <div className="row switchrow">
                  自然画面显示分镜标题
                  <span className="grow" />
                  <Switch
                    value={!!b.chapterTitles}
                    change={(chapterTitles) => change({ chapterTitles })}
                  />
                </div>
                {voiceBox}
                <label>配音风格</label>
                <textarea
                  value={b.style}
                  rows={3}
                  maxLength={180}
                  onChange={(e) => change({ style: e.target.value }, true)}
                />
                <button
                  className="tinted"
                  onClick={safe(() => save().then(() => toast("已保存")))}
                >
                  <Save />
                  保存项目
                </button>
              </>
            )}
          </div>
        </section>
      </div>
      <footer>
        <div className="timelinebar">
          <b>时间轴</b>
          <i className="divider" />
          <Icon label="复制分镜" icon={Copy} onClick={() => insert(true)} />
          <Icon
            label="删除分镜"
            icon={Trash2}
            disabled={b.scenes.length === 1}
            onClick={() =>
              replace(
                b.scenes.filter((_, i) => i !== idx),
                Math.max(0, idx - 1),
              )
            }
          />
          <div className="grow" />
          {!allSound && (
            <button
              className="link"
              onClick={safe(() => run(true))}
              disabled={voiceBusy}
            >
              补齐配音
            </button>
          )}
          <Icon
            label="缩小"
            icon={ZoomOut}
            onClick={() => Z(Math.max(1, zoom - 0.5))}
          />
          <input
            aria-label="缩放"
            type="range"
            min="1"
            max="5"
            step=".1"
            value={zoom}
            onChange={(e) => Z(Number(e.target.value))}
          />
          <Icon
            label="放大"
            icon={ZoomIn}
            onClick={() => Z(Math.min(5, zoom + 0.5))}
          />
          <i className="divider" />
          <Icon label="适应时间轴" icon={Scan} onClick={() => Z(1)} />
        </div>
        <div className="tracks">
          <div className="tracknames">
            <div />
            <div>
              <Film />
              视频
            </div>
            <div>
              <Mic />
              配音
            </div>
            <button
              title="显示或隐藏字幕"
              onClick={() => change({ subtitles: !sub })}
            >
              {sub ? <Captions /> : <EyeOff />}字幕
            </button>
          </div>
          <div className="strip" ref={scroll}>
            <div
              className="trackgrid"
              style={{ width: zoom * 100 + "%" }}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                const r = e.currentTarget.getBoundingClientRect();
                seek(Math.round(((e.clientX - r.left) * tl.frames) / r.width));
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  let r = e.currentTarget.getBoundingClientRect();
                  seek(
                    Math.round(((e.clientX - r.left) * tl.frames) / r.width),
                  );
                }
              }}
            >
              <div className="ruler">
                {Array.from(
                  { length: Math.ceil(tl.frames / 30 / timeStep) },
                  (_, i) => (
                    <span
                      style={{ left: (i * timeStep * 3000) / tl.frames + "%" }}
                      key={i}
                    >
                      {tm(i * timeStep * 30)}
                    </span>
                  ),
                )}
              </div>
              {["video", "sound", "captions"].map((k) => (
                <div key={k} className={k}>
                  {tl.scenes.map((s, i) => (
                    <div
                      key={i}
                      style={{ width: (s.frames / tl.frames) * 100 + "%" }}
                      className={i === idx ? "current" : ""}
                    >
                      {k === "video" ? (
                        <>
                          {Array.from(
                            {
                              length: Math.max(
                                1,
                                Math.round((s.frames / tl.frames) * zoom * 12),
                              ),
                            },
                            (_, z) => (
                              <Thumb
                                key={z}
                                art={s.graphic}
                                theme={b.template}
                              />
                            ),
                          )}
                          <span className="number">{pad(i + 1)}</span>
                        </>
                      ) : k === "sound" ? (
                        s.sound ? (
                          <Wave peaks={s.sound.peaks} />
                        ) : (
                          <small>待配音</small>
                        )
                      ) : (
                        <span style={{ opacity: sub ? 1 : 0.35 }}>
                          {s.text}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ))}
              <div
                className="cursor"
                style={{ left: Math.min(99.9, (f * 100) / tl.frames) + "%" }}
              />
            </div>
          </div>
        </div>
      </footer>
      {modal && (
        <div
          className="backdrop"
          onMouseDown={(e) => {
            if (e.currentTarget === e.target && !creating) M("");
          }}
        >
          <section className="dialog">
            <div className="heading">
              {modal}
              <div className="grow" />
              <Icon
                icon={X}
                disabled={creating}
                label="关闭"
                onClick={() => M("")}
              />
            </div>
            <div className="content">
              {modal === "项目库" && (
                <>
                  <div className="row">
                    <button
                      className="primary"
                      onClick={() => show("新建项目")}
                    >
                      <Plus />
                      新建项目
                    </button>
                    <button
                      className="light"
                      onClick={safe(async () => {
                        let q = await save(true, {
                          ...b,
                          title: b.title.slice(0, 16) + " 副本",
                        });
                        open(q);
                      })}
                    >
                      <Copy />
                      另存副本
                    </button>
                  </div>
                  {info.items.map((q) => (
                    <div className="record" key={q.id}>
                      <button
                        onClick={() => {
                          if (canLeave()) {
                            open(q);
                            localStorage.lastProject = q.id;
                          }
                        }}
                      >
                        <Thumb
                          art={q.brief.scenes[0].graphic}
                          theme={q.brief.template}
                        />
                        <span>
                          <b>{q.brief.title}</b>
                          <small>
                            {q.brief.scenes.length} 个分镜 ·{" "}
                            {new Date(q.updated * 1000).toLocaleString()}
                          </small>
                        </span>
                      </button>
                      <div className="grow" />
                      <Icon
                        label="删除项目"
                        icon={Trash2}
                        disabled={q.id === project.id}
                        onClick={safe(async () => {
                          if (confirm("删除该项目？已导出的文件仍会保留。")) {
                            await api(
                              "projects/" + q.id + "?revision=" + q.revision,
                              null,
                              "DELETE",
                            );
                            await refresh();
                          }
                        })}
                      />
                    </div>
                  ))}
                </>
              )}
              {modal === "新建项目" && (
                <>
                  <label>主题或分段文案</label>
                  <textarea
                    autoFocus
                    rows={5}
                    maxLength={800}
                    value={topic}
                    placeholder="例如：为什么雨后会出现彩虹？也可以直接粘贴文案，每行一个分镜。"
                    onChange={(e) => topicSet(e.target.value)}
                  />
                  <label>视觉模板</label>
                  <Select value={mode} items={themes} change={modeSet} />
                  <label>AI 分镜数量 · {count} 个</label>
                  <input
                    type="range"
                    min="2"
                    max="12"
                    value={count}
                    onChange={(e) => N(+e.target.value)}
                  />
                  <p>
                    AI 分镜会将输入内容发送给已登录的
                    Codex，使用账户额度。按行拆分仅在本地处理。
                  </p>
                  {err && <p className="error">{err}</p>}
                  <div className="actions">
                    <button
                      className="light"
                      disabled={creating}
                      onClick={() => startNew(false)}
                    >
                      按行拆分
                    </button>
                    <button
                      className="primary"
                      disabled={creating}
                      onClick={() => startNew(true)}
                    >
                      {creating ? (
                        <LoaderCircle className="spin" />
                      ) : (
                        <Sparkles />
                      )}
                      {creating ? "生成中…" : "AI 生成分镜"}
                    </button>
                  </div>
                </>
              )}
              {modal === "导出视频" && (
                <>
                  <div className="summary">
                    <Thumb art={b.scenes[0].graphic} theme={b.template} />
                    <div>
                      <b>{b.title}</b>
                      <p>
                        {b.scenes.length} 个分镜 · {!allSound ? "约 " : ""}
                        {seconds(tl.frames)} · {names[b.voice]}
                      </p>
                    </div>
                  </div>
                  <label>画幅</label>
                  {ratio}
                  <p>
                    {wide ? "1920 × 1080" : "1080 × 1920"} · 30 fps · H.264 /
                    AAC
                  </p>
                  <div className="row switchrow">
                    字幕嵌入画面
                    <div className="grow" />
                    <Switch
                      value={sub}
                      change={(subtitles) => change({ subtitles })}
                    />
                  </div>
                  <p>
                    {allSound
                      ? "将复用已有配音。"
                      : "系统会自动补齐配音并更新时长。"}
                    完成后可在任务记录下载视频、配音、字幕和分镜。
                  </p>
                  <div className="actions">
                    <button
                      className="light"
                      onClick={safe(() =>
                        run(true).then(() => show("任务记录")),
                      )}
                      disabled={loading}
                    >
                      只导出配音和字幕
                    </button>
                    <button
                      className="primary"
                      onClick={safe(() => run())}
                      disabled={loading}
                    >
                      <Upload />
                      开始渲染
                    </button>
                  </div>
                </>
              )}
              {modal === "任务记录" && (
                <>
                  {!jobs.length && <p>暂无任务</p>}
                  {jobs.map((j) => (
                    <div className="task" key={j.job_id}>
                      <div className="row">
                        <b>{j.brief.title}</b>
                        <span className="grow" />
                        <small>
                          {new Date(j.updated * 1000).toLocaleString()}
                        </small>
                      </div>
                      <p>
                        {stages[j.stage]}{" "}
                        {j.progress != null ? j.progress + "%" : ""}
                        {j.completed != null
                          ? j.completed + "/" + j.brief.scenes.length
                          : ""}{" "}
                        · {names[j.brief.voice]}{" "}
                        {j.duration && " · " + j.duration.toFixed(1) + "s"}
                      </p>
                      {j.stage === "failed" && (
                        <p className="error">{j.error}</p>
                      )}
                      <div className="row wrap">
                        {j.assets.includes("video.mp4") && (
                          <button
                            className="link"
                            onClick={() => {
                              clipSet(j);
                              M("成片预览");
                            }}
                          >
                            <SquarePlay />
                            播放
                          </button>
                        )}
                        {j.assets
                          .filter((x) => x !== "preview.jpg")
                          .map((x) => (
                            <a
                              key={x}
                              href={media(j, x)}
                              download={j.brief.title + "-" + x}
                            >
                              {x.split(".")[1].toUpperCase()}
                              <Download size={13} />
                            </a>
                          ))}
                        <button
                          className="light"
                          onClick={() => {
                            if (canLeave()) open({ brief: j.brief }, true);
                          }}
                        >
                          编辑副本
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}
              {modal === "成片预览" && (
                <>
                  <video controls autoPlay src={media(clip, "video.mp4")} />
                  <button onClick={() => M("任务记录")}>
                    <ChevronLeft />
                    返回记录
                  </button>
                </>
              )}
              {modal === "系统设置" && (
                <>
                  <h3>本地服务</h3>
                  <p>{info.engine?.root}</p>
                  {Object.entries(info.engine?.checks || {}).map(([k, v]) => (
                    <div className="row service" key={k}>
                      {k}
                      <div className="grow" />
                      {v ? "已就绪" : "未找到"}
                    </div>
                  ))}
                  <p>空格播放或暂停，方向键逐帧移动，⌘ S 保存，⌘ Z 撤销。</p>
                  <button
                    className="light"
                    onClick={safe(() =>
                      refresh().then(() => toast("状态已更新")),
                    )}
                  >
                    <RefreshCw />
                    刷新状态
                  </button>
                </>
              )}
            </div>
          </section>
        </div>
      )}
      {msg && <div className="toast">{msg}</div>}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
