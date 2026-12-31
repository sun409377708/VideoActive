import React from "react";
import {
  AbsoluteFill,
  Composition,
  registerRoot,
  useCurrentFrame,
} from "remotion";
// IMPORTS
const shots: React.ComponentType<any>[] = [/* SHOTS */];
function Film(p: any) {
  const f = useCurrentFrame();
  const index = p.scenes.findIndex((s) => f < s.start + s.frames);
  const scene = p.scenes[index],
    Shot = shots[index];
  const w = p.layout === "portrait" ? 1080 : 1920,
    h = 3000 - w;
  const caption = scene.cues.find((c) => f >= c.start && f < c.end)?.text;
  return (
    <AbsoluteFill
      style={{ background: "#091627", fontFamily: "PingFang SC,sans-serif" }}
    >
      <Shot
        frame={f - scene.start}
        t={(f - scene.start) / 30}
        progress={(f - scene.start) / Math.max(1, scene.frames - 1)}
        width={w}
        height={h}
        scene={scene}
        index={index}
      />
      {p.subtitles && caption && (
        <div
          style={{
            position: "absolute",
            bottom: "7%",
            width: "100%",
            textAlign: "center",
          }}
        >
          <span
            style={{
              display: "inline-block",
              padding: "10px 28px",
              background: "#071324bc",
              color: "white",
              borderRadius: 18,
              fontSize: Math.min(52, (w * 0.85) / caption.length),
            }}
          >
            {caption}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
}
registerRoot(() => (
  <Composition
    id="LocalVideo"
    component={Film}
    fps={30}
    durationInFrames={90}
    width={1920}
    height={1080}
    calculateMetadata={({ props: p }) => ({
      durationInFrames: p.frames,
      width: p.layout === "portrait" ? 1080 : 1920,
      height: p.layout === "portrait" ? 1920 : 1080,
    })}
  />
));
