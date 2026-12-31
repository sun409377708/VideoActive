import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
export const landscapes = [
  "mountain",
  "forest",
  "river",
  "fern",
  "birds",
  "stars",
];
export function landscapeStyle(id: string, wide = true): React.CSSProperties {
  const i = Math.max(0, landscapes.indexOf(id));
  const w = wide ? 256 : 810;
  return {
    position: "absolute",
    width: w + "%",
    height: "auto",
    maxWidth: "none",
    left: 50 - (((i % 2) + 0.5) * w) / 2 + "%",
    top:
      50 -
      ((Math.floor(i / 2) + 0.5) * w * (wide ? 16 / 9 : 9 / 16) * 2) / 9 +
      "%",
  };
}
const tau = 2 * Math.PI;
const many = (n: number, fn: (j: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, j) => (
    <React.Fragment key={j}>{fn(j)}</React.Fragment>
  ));
export const draw = (
  kind: string,
  t: number,
  a: string,
  b: string,
  fg: string,
) => {
  const phase = t * 3;
  const wave = (i: number, env: number) =>
    Array.from({ length: 91 }, (_, j) => {
      const u = j / 90;
      return [
        j * 8 - 360,
        env *
          Math.sin(Math.PI * u) *
          Math.sin(2 * tau * u - phase + i * 0.075) +
          i * 5,
      ].join(",");
    }).join(" ");
  if (kind === "wave")
    return (
      <>
        {many(23, (i) => (
          <polyline
            points={wave(i - 11, 124 + 50 * Math.cos(t * 3))}
            stroke={i > 11 ? a : b}
            strokeWidth="5"
            opacity=".84"
            fill="none"
          />
        ))}
      </>
    );
  if (kind === "orbit")
    return (
      <>
        {many(6, (i) => (
          <circle
            r={((i * 55 + 100 * t) % 330) + 1}
            fill="none"
            stroke={i % 2 ? a : b}
            strokeWidth={11}
            opacity={1 - ((i * 55 + 100 * t) % 330) / 330}
          />
        ))}
        <circle r={42 + 11 * Math.sin(t * 8)} fill={a} />
      </>
    );
  if (kind === "clock")
    return (
      <>
        <circle r="266" stroke={fg} strokeWidth="16" fill="none" />
        {many(12, (i) => (
          <path
            d="M0 -219v24"
            stroke={b}
            strokeWidth="14"
            transform={"rotate(" + i * 30 + ")"}
          />
        ))}
        <path
          d="M0 -156V0L94 30"
          stroke={a}
          strokeLinecap="round"
          strokeWidth="22"
          fill="none"
          transform={"rotate(" + t * 42 + ")"}
        />
      </>
    );
  if (kind === "water")
    return (
      <g transform={"translate(0 " + Math.sin(t * 3) * 19 + ")"}>
        <path
          d="M0 -282C-55 -160 -210 0 -210 85A210 210 0 0 0 210 85C210 0 55 -160 0 -282"
          fill={b}
        />
        <path
          d="M-138 53Q-159 157 -64 193"
          stroke="white"
          strokeWidth="24"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  if (kind === "sun")
    return (
      <>
        <circle r={144 + 9 * Math.sin(t * 4)} fill={a} />
        {many(16, (i) => (
          <path
            d="M0 -210v-62"
            strokeLinecap="round"
            transform={"rotate(" + (22.5 * i + t * 13) + ")"}
            stroke={i % 2 ? b : a}
            strokeWidth="20"
          />
        ))}
      </>
    );
  if (kind === "check")
    return (
      <>
        <circle r="240" fill={b} />
        <path
          d="M-116 5L-28 91L127 -88"
          stroke="white"
          strokeWidth="40"
          strokeLinecap="round"
          fill="none"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={Math.max(0, 1 - t * 1.7)}
        />
      </>
    );
  return (
    <>
      <path
        d="M-348 0H-156L-108 -78L-42 162L37 -205L96 62L158 0H348"
        strokeWidth="22"
        stroke={a}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={Math.max(0, 1 - t * 1.6)}
      />
      <circle cx="348" r={19 + 9 * Math.sin(t * 6)} fill={b} />
    </>
  );
};
export const Video = (p: any) => {
  const f = useCurrentFrame(),
    wide = p.layout === "landscape",
    dark = p.template === "night";
  const [bg, fg, a, b] = dark
    ? ["#101632", "#F5F1FF", "#A398FF", "#28C6BC"]
    : ["#FFFAEC", "#153955", "#FC7653", "#09888B"];
  const w = wide ? 1920 : 1080,
    h = wide ? 1080 : 1920;
  const idx = Math.max(
      0,
      p.scenes.findIndex((s: any) => s.start + s.frames > f),
    ),
    s = p.scenes[idx];
  const t = (f - s.start) / 30,
    appear = 1 - Math.pow(1 - Math.min(1, (t + 0.08) * 1.9), 3);
  const cap =
    p.subtitles === false
      ? ""
      : s.cues.find((c: any) => f >= c.start && f < c.end)?.text || "";
  if (landscapes.includes(s.graphic)) {
    const first = f - s.start;
    return (
      <AbsoluteFill
        style={{
          background: "#10131c",
          overflow: "hidden",
          fontFamily: "PingFang SC,sans-serif",
          color: "white",
        }}
      >
        <Img
          src={p.image || staticFile("wild.png")}
          style={{
            ...landscapeStyle(s.graphic, wide),
            opacity: Math.min(
              1,
              0.72 + first / 28,
              0.7 + (s.frames - first) / 34,
            ),
            filter: dark
              ? "saturate(.83) brightness(.77) hue-rotate(8deg)"
              : p.template === "ink"
                ? "sepia(.32)"
                : "none",
          }}
        />
        <AbsoluteFill
          style={{
            background: "linear-gradient(transparent 61%,rgba(3,6,14,.52))",
          }}
        />
        <svg width={w} height={h} style={{ position: "absolute" }}>
          {many(20, (i) => (
            <circle
              cx={(i * 317 + t * (6 + (i % 9))) % w}
              cy={h * 0.32 + ((i * 233) % Math.floor(h * 0.64)) - t * 8}
              r={(i % 4) + 1}
              fill="white"
              opacity={0.14 + 0.13 * Math.sin(i + t * 1.8)}
            />
          ))}
        </svg>
        {p.chapterTitles && (
          <div
            style={{
              position: "absolute",
              top: "44%",
              width: "100%",
              textAlign: "center",
              fontSize: Math.min(108, (w * 0.85) / s.title.length),
              letterSpacing: 5,
              fontWeight: 600,
              opacity: appear,
              textShadow: "0 3px 30px #0008",
            }}
          >
            {s.title}
          </div>
        )}
        <div
          style={{
            position: "absolute",
            bottom: "8%",
            width: "100%",
            textAlign: "center",
            fontSize: Math.min(52, (w - 110) / Math.max(1, cap.length)),
            fontWeight: 500,
            letterSpacing: 1.4,
            textShadow: "0 2px 8px #000",
          }}
        >
          {cap}
        </div>
      </AbsoluteFill>
    );
  }
  const sz = Math.min(
    wide ? 90 : 104,
    (wide ? 780 : 930) / [...s.title].length,
  );
  return (
    <AbsoluteFill
      style={{
        background: bg,
        fontFamily: "PingFang SC,sans-serif",
        color: fg,
      }}
    >
      <svg width={w} height={h} fill={fg} fontWeight={500}>
        <circle cx="95" cy="102" r="17" fill={a} />
        <text x="132" y="116" fontSize="37">
          {p.title}
        </text>
        <text x={w - 80} y="116" textAnchor="end" fontSize="36">
          {String(idx + 1).padStart(2, "0")} / {p.scenes.length}
        </text>
        <g
          transform={
            "translate(" +
            (wide ? 1400 : 540) +
            " " +
            (wide ? 528 : 1000) +
            ") scale(" +
            appear * (wide ? 1 : 1.16) +
            ")"
          }
        >
          <circle r="368" fill={b} opacity=".07" />
          {draw(s.graphic, t, a, b, fg)}
        </g>
        <text
          x={wide ? 98 : 540}
          y={(wide ? 548 : 474) + (1 - appear) * 60}
          opacity={appear}
          fontSize={sz}
          fontWeight="650"
          textAnchor={wide ? "start" : "middle"}
        >
          {s.title}
        </text>
        <text
          x={w / 2}
          y={h - 198}
          textAnchor="middle"
          fontSize={Math.min(53, (w - 140) / Math.max(1, [...cap].length))}
        >
          {cap}
        </text>
        <rect
          x="80"
          y={h - 100}
          width={w - 160}
          height="8"
          rx="4"
          fill={fg}
          opacity=".13"
        />
        <rect
          x="80"
          y={h - 100}
          width={((w - 160) * (f + 1)) / p.frames}
          height="8"
          rx="4"
          fill={a}
        />
      </svg>
    </AbsoluteFill>
  );
};
