import React from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, theme } from "./theme";
import { loadFonts } from "./components/Fonts";
import { Grade, Grain, Progress, Vignette } from "./components/Layers";
import { Captions } from "./components/Captions";
import { PopCard } from "./components/PopCard";
import { Particles3D } from "./components/ThreeD";
import { MotionScene } from "./scenes/MotionScene";
import { CLIP, hook, pops, scenes, words, zooms } from "./edit";

loadFonts();

// Talking-head footage: color-corrected, with snappy punch-in zoom cuts
// (4-frame ease between levels) and a slow drift so the frame never sits dead.
const Footage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  let i = 0;
  while (i + 1 < zooms.length && zooms[i + 1].at <= t) i++;
  const prev = zooms[Math.max(0, i - 1)].scale;
  const cur = zooms[i].scale;
  const since = frame - Math.round(zooms[i].at * fps);
  const z = interpolate(since, [0, 4], [i === 0 ? cur : prev, cur], {
    ...clamp,
    easing: theme.ease.out,
  });
  const drift = 1 + interpolate(since, [0, fps * 6], [0, 0.03], clamp);
  const flash = interpolate(since, [0, 3], [0.22, 0], clamp);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: theme.colors.bg }}>
      <OffthreadVideo
        src={staticFile(CLIP)}
        muted
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: theme.grade.filter,
          transformOrigin: "50% 30%", // the face
          transform: `scale(${z * drift})`,
        }}
      />
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: i === 0 ? 0 : flash }} />
    </AbsoluteFill>
  );
};

const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const out = interpolate(frame, [durationInFrames - 8, durationInFrames], [0, 1], {
    ...clamp,
    easing: theme.ease.in,
  });
  return (
    <div
      style={{
        position: "absolute",
        top: 170,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        flexWrap: "wrap",
        columnGap: 24,
        padding: "0 60px",
        opacity: 1 - out,
        transform: `translateY(${-out * 50}px)`,
      }}
    >
      {hook.text.split(" ").map((raw, i) => {
        const hero = raw.startsWith("*");
        const p = spring({ frame: frame - i * 4, fps, config: theme.spring.bouncy });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              fontFamily: theme.fonts.display,
              fontSize: 122,
              letterSpacing: "-0.03em",
              color: hero ? theme.colors.primary : theme.colors.text,
              WebkitTextStroke: `4px ${theme.colors.ink}`,
              paintOrder: "stroke fill",
              textShadow: `0 10px 0 ${theme.colors.shadow}${hero ? `, 0 0 60px ${theme.colors.glow}` : ""}`,
              opacity: p,
              transform: `perspective(800px) translateY(${interpolate(p, [0, 1], [-80, 0])}px) rotateX(${interpolate(p, [0, 1], [90, 0])}deg) scale(${interpolate(p, [0, 1], [1.4, 1])})`,
            }}
          >
            {raw.replace(/\*/g, "")}
          </span>
        );
      })}
    </div>
  );
};

const sec = (s: number, fps: number) => Math.round(s * fps);

export const Montage: React.FC = () => {
  const { fps, durationInFrames } = useVideoConfig();
  const hidden: [number, number][] = scenes.map((s) => [s.from, s.to]);
  return (
    <AbsoluteFill style={{ background: theme.colors.bg }}>
      {/* 1 — assets: graded footage */}
      <Footage />
      {/* 2 — gold dust with depth over the footage, subtle */}
      <AbsoluteFill style={{ opacity: 0.45 }}>
        <Particles3D count={22} seed="footage" />
      </AbsoluteFill>
      {/* 3 — graphics/type */}
      <Sequence durationInFrames={sec(hook.to, fps)} name="Hook">
        <Hook />
      </Sequence>
      {pops.map((p, i) => (
        <Sequence key={`pop-${i}`} from={sec(p.from, fps)} durationInFrames={sec(p.to - p.from, fps)} name={`Pop ${i + 1}`}>
          <PopCard pop={p} />
        </Sequence>
      ))}
      <Captions words={words} hiddenRanges={hidden} />
      {scenes.map((s, i) => (
        <Sequence key={`sc-${i}`} from={sec(s.from, fps)} durationInFrames={sec(s.to - s.from, fps)} name={`Scene ${i + 1}`}>
          <MotionScene scene={s} />
        </Sequence>
      ))}
      {/* 4 — grade, 5 — grain + vignette */}
      <Grade />
      <Grain />
      <Vignette />
      <Progress total={durationInFrames} />

      {/* sound: original voice + SFX 2–3 frames before each visual hit */}
      <Audio src={staticFile(CLIP)} />
      <Sequence from={0} durationInFrames={sec(1.2, fps)}>
        <Audio src={staticFile("sfx/hit.wav")} volume={0.5} />
      </Sequence>
      {scenes.map((s, i) => (
        <React.Fragment key={`sfx-${i}`}>
          <Sequence from={Math.max(0, sec(s.from, fps) - 3)} durationInFrames={sec(0.6, fps)}>
            <Audio src={staticFile("sfx/whoosh.wav")} volume={0.45} />
          </Sequence>
          <Sequence from={sec(s.from, fps) + 8} durationInFrames={sec(1.2, fps)}>
            <Audio src={staticFile("sfx/shimmer.wav")} volume={0.18} />
          </Sequence>
        </React.Fragment>
      ))}
      {pops.map((p, i) => (
        <Sequence key={`psfx-${i}`} from={Math.max(0, sec(p.from, fps) - 2)} durationInFrames={sec(0.3, fps)}>
          <Audio src={staticFile("sfx/pop.wav")} volume={0.35} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
