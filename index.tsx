import React from "react";
import { registerRoot, Composition } from "remotion";
import { Video } from "./Composition";
registerRoot(() => (
  <Composition
    id="LocalVideo"
    component={Video}
    fps={30}
    durationInFrames={90}
    width={1080}
    height={1920}
    defaultProps={{
      layout: "portrait",
      template: "ink",
      frames: 90,
      title: "声音小实验",
      scenes: [
        {
          start: 0,
          frames: 90,
          graphic: "wave",
          title: "声音从哪里来？",
          cues: [],
        },
      ],
    }}
    calculateMetadata={({ props: p }) => ({
      durationInFrames: p.frames,
      width: p.layout === "landscape" ? 1920 : 1080,
      height: p.layout === "landscape" ? 1080 : 1920,
    })}
  />
));
