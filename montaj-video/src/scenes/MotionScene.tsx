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

const Steps: React.FC<{ items: string[]; delay: number }> = ({ items, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 860 }}>
      {items.map((it, i) => {
        const p = spring({ frame: frame - delay - i * 8, fps, config: theme.spring.smooth });
        return (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 30,
              padding: "26px 34px",
              borderRadius: 30,
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.14)",
              boxShadow: "0 40px 80px -30px rgba(0,0,0,0.7)",
              opacity: p,
              transform: `perspective(1200px) translateX(${interpolate(p, [0, 1], [-120, 0])}px) rotateY(${interpolate(p, [0, 1], [35, 0])}deg)`,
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
                background: i === 0 ? theme.colors.primary : theme.colors.textDim,
              }}
            >
              {i + 1}
            </div>
            <div
              style={{
                fontFamily: theme.fonts.displayBold,
                fontSize: 54,
                lineHeight: 1.1,
                color: theme.colors.text,
              }}
            >
              {it}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Counter: React.FC<{ value: number; suffix?: string; delay: number }> = ({
  value,
  suffix = "",
  delay,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: { damping: 30, stiffness: 60 } });
  const v = Math.round(interpolate(p, [0, 1], [0, value]));
  return (
    <div
      style={{
        fontFamily: theme.fonts.display,
        fontSize: 300,
        lineHeight: 1,
        letterSpacing: "-0.04em",
        color: theme.colors.primary,
        fontVariantNumeric: "tabular-nums",
        textShadow: `0 0 80px ${theme.colors.glow}`,
        transform: `scale(${interpolate(p, [0, 1], [0.7, 1])})`,
      }}
    >
      {v}
      {suffix}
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
        {scene.kind === "number" && (
          <div style={{ position: "absolute", top: 380 }}>
            <Rings3D size={760} delay={0} />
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
        {scene.kind === "number" && scene.value !== undefined && (
          <Counter value={scene.value} suffix={scene.suffix} delay={6} />
        )}
        <KineticTitle
          text={scene.big}
          delay={8}
          size={scene.kind === "list" ? 92 : scene.big.length > 22 ? 104 : 132}
        />
        {scene.kind === "list" && scene.items && <Steps items={scene.items} delay={18} />}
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
