import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, theme } from "../theme";
import { BgMesh } from "../components/Layers";
import { Particles3D, Rings3D, Star3D } from "../components/ThreeD";
import type { Scene } from "../edit";

// Big title: words rise in one by one; the word wrapped in *stars* is the hero.
const KineticTitle: React.FC<{ text: string; delay: number; size: number }> = ({
  text,
  delay,
  size,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        columnGap: 26,
        rowGap: 4,
        padding: "0 70px",
      }}
    >
      {text.split(" ").map((raw, i) => {
        const hero = raw.startsWith("*");
        const word = raw.replace(/\*/g, "");
        const p = spring({ frame: frame - delay - i * 4, fps, config: theme.spring.snappy });
        const u = spring({ frame: frame - delay - i * 4 - 6, fps, config: theme.spring.smooth });
        return (
          <span
            key={i}
            style={{
              position: "relative",
              display: "inline-block",
              fontFamily: theme.fonts.display,
              fontSize: size,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              textTransform: "uppercase",
              color: hero ? theme.colors.primary : theme.colors.text,
              textShadow: hero ? `0 0 60px ${theme.colors.glow}` : "none",
              opacity: p,
              transform: `perspective(900px) translateY(${interpolate(p, [0, 1], [70, 0])}px) rotateX(${interpolate(p, [0, 1], [-75, 0])}deg) scale(${interpolate(p, [0, 1], [0.9, 1])})`,
            }}
          >
            {word}
            {hero && (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: -8,
                  height: 10,
                  borderRadius: 10,
                  width: `${u * 100}%`,
                  background: theme.colors.primary,
                }}
              />
            )}
          </span>
        );
      })}
    </div>
  );
};

// Steps light up exactly when the speaker says them (`at`, clip seconds).
const Steps: React.FC<{ items: { text: string; at: number }[]; sceneFrom: number }> = ({
  items,
  sceneFrom,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 900 }}>
      {items.map((it, i) => {
        const startF = Math.round((it.at - sceneFrom) * fps) - 6;
        const p = spring({ frame: frame - Math.min(startF, 14 + i * 6), fps, config: theme.spring.smooth });
        const on = spring({ frame: frame - startF, fps, config: theme.spring.bouncy });
        const next = items[i + 1];
        const isCur = frame >= startF && (!next || frame < Math.round((next.at - sceneFrom) * fps) - 6);
        return (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 30,
              padding: "28px 34px",
              borderRadius: 30,
              background: isCur ? "rgba(242,184,75,0.16)" : "rgba(255,255,255,0.06)",
              border: `2px solid ${isCur ? theme.colors.primary : "rgba(255,255,255,0.12)"}`,
              boxShadow: isCur
                ? `0 40px 80px -30px rgba(0,0,0,0.7), 0 0 50px ${theme.colors.glow}`
                : "0 40px 80px -30px rgba(0,0,0,0.7)",
              opacity: p * interpolate(on, [0, 1], [0.45, 1], clamp),
              transform: `perspective(1200px) translateX(${interpolate(p, [0, 1], [-120, 0])}px) rotateY(${interpolate(p, [0, 1], [35, 0])}deg) scale(${interpolate(on, [0, 1], [0.94, isCur ? 1.04 : 1], clamp)})`,
            }}
          >
            <div
              style={{
                flex: "0 0 86px",
                height: 86,
                borderRadius: 24,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: theme.fonts.display,
                fontSize: 50,
                color: theme.colors.ink,
                background: isCur ? theme.colors.primary : theme.colors.textDim,
                transform: `rotate(${interpolate(on, [0, 1], [-90, 0], clamp)}deg)`,
              }}
            >
              {i + 1}
            </div>
            <div
              style={{
                fontFamily: theme.fonts.displayBold,
                fontSize: 56,
                lineHeight: 1.1,
                color: theme.colors.text,
              }}
            >
              {it.text}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Arabic dua: each word glows gold as it is recited; transliteration + source below.
const Dua: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ar = scene.ar ?? [];
  const t = scene.from + frame / fps;
  const tr = spring({ frame: frame - 20, fps, config: theme.spring.smooth });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
      <div
        dir="rtl"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 26,
          rowGap: 10,
          padding: "0 70px",
        }}
      >
        {ar.map((w, i) => {
          const f = Math.round((w.at - scene.from) * fps);
          const p = spring({ frame: frame - Math.min(f - 6, 4 + i * 2), fps, config: theme.spring.snappy });
          const lit = t >= w.at - 0.05;
          const hot = lit && (i === ar.length - 1 ? t < w.at + 0.9 : t < ar[i + 1].at);
          const g = spring({ frame: frame - f, fps, config: theme.spring.bouncy });
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                fontFamily: theme.fonts.arabic,
                fontSize: 104,
                lineHeight: 1.55,
                color: lit ? (hot ? theme.colors.primary : theme.colors.text) : "rgba(255,255,255,0.35)",
                textShadow: hot ? `0 0 50px ${theme.colors.glow}` : "none",
                opacity: p,
                transform: `translateY(${interpolate(p, [0, 1], [30, 0])}px) scale(${hot ? interpolate(g, [0, 1], [1.2, 1.08]) : 1})`,
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
      {scene.translit && (
        <div
          style={{
            fontFamily: theme.fonts.serif,
            fontSize: 48,
            lineHeight: 1.3,
            color: theme.colors.textDim,
            textAlign: "center",
            padding: "0 100px",
            opacity: tr,
            transform: `translateY(${interpolate(tr, [0, 1], [24, 0])}px)`,
          }}
        >
          {scene.translit}
        </div>
      )}
      {scene.source && (
        <div
          style={{
            fontFamily: theme.fonts.body,
            fontSize: 34,
            letterSpacing: "0.04em",
            color: theme.colors.textDim,
            border: "1px solid rgba(255,255,255,0.25)",
            borderRadius: 40,
            padding: "12px 28px",
            opacity: spring({ frame: frame - 30, fps, config: theme.spring.smooth }),
          }}
        >
          {scene.source}
        </div>
      )}
    </div>
  );
};

// Full-screen motion cutaway. The speaker's voice keeps playing underneath.
export const MotionScene: React.FC<{ scene: Scene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: theme.spring.smooth });
  const exitP = interpolate(frame, [durationInFrames - 9, durationInFrames], [0, 1], {
    ...clamp,
    easing: theme.ease.in,
  });
  const breathe = 1 + Math.sin(frame / 22) * 0.012;
  const kicker = spring({ frame: frame - 4, fps, config: theme.spring.snappy });

  return (
    <AbsoluteFill
      style={{
        // scale-through entrance, fast zoom-out exit with blur
        clipPath: `circle(${interpolate(enter, [0, 1], [0, 120])}% at 50% 50%)`,
        transform: `scale(${(1 + exitP * 0.25) * breathe})`,
        opacity: 1 - exitP,
        filter: `blur(${exitP * 14}px)`,
      }}
    >
      <BgMesh />
      <Particles3D seed={scene.big} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 50 }}>
        {scene.kind === "title" && (
          <div style={{ marginBottom: 10 }}>
            <Star3D size={360} delay={2} />
          </div>
        )}
        {scene.kind === "dua" && (
          <div style={{ marginBottom: -10 }}>
            <Star3D size={230} delay={0} depth={10} />
          </div>
        )}
        {scene.kind === "rings" && (
          <div style={{ position: "absolute", top: 560 }}>
            <Rings3D size={800} delay={0} />
          </div>
        )}
        {scene.kicker && (
          <div
            style={{
              fontFamily: theme.fonts.serif,
              fontSize: 58,
              color: theme.colors.textDim,
              opacity: kicker,
              transform: `translateY(${interpolate(kicker, [0, 1], [24, 0])}px)`,
            }}
          >
            {scene.kicker}
          </div>
        )}
        {scene.big && (
          <KineticTitle
            text={scene.big}
            delay={6}
            size={scene.kind === "list" ? 120 : scene.big.length > 22 ? 112 : 132}
          />
        )}
        {scene.kind === "dua" && <Dua scene={scene} />}
        {scene.kind === "list" && scene.items && <Steps items={scene.items} sceneFrom={scene.from} />}
        {scene.sub && (
          <div
            style={{
              fontFamily: theme.fonts.body,
              fontSize: 46,
              color: theme.colors.textDim,
              textAlign: "center",
              padding: "0 110px",
              opacity: spring({ frame: frame - 22, fps, config: theme.spring.smooth }),
            }}
          >
            {scene.sub}
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
