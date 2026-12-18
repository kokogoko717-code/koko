import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, theme } from "../theme";

// Extruded 8-point star (two squares 45° apart), built from stacked layers in
// CSS 3D space so it reads as a solid gold object while it turns.
export const Star3D: React.FC<{
  size?: number;
  delay?: number;
  depth?: number;
}> = ({ size = 420, delay = 0, depth = 14 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.bouncy });
  const rotY = interpolate(p, [0, 1], [-160, 0]) + (frame - delay) * 1.6;
  const rotX = 14 + Math.sin(frame / 26) * 8;
  const float = Math.sin(frame / 30) * 10;
  const layers = Array.from({ length: depth });
  const square = (rot: number, z: number, i: number) => {
    const front = i === depth - 1;
    return (
      <div
        key={`${rot}-${i}`}
        style={{
          position: "absolute",
          inset: 0,
          margin: "auto",
          width: size * 0.7,
          height: size * 0.7,
          borderRadius: size * 0.04,
          transform: `translateZ(${z}px) rotate(${rot}deg)`,
          background: front
            ? `linear-gradient(135deg, #FFE7A8 0%, ${theme.colors.primary} 45%, #9A6418 100%)`
            : `linear-gradient(135deg, #B98228, #6E4510)`,
          boxShadow: front ? `inset 0 0 ${size * 0.08}px rgba(255,255,255,0.5)` : "none",
        }}
      />
    );
  };
  return (
    <div
      style={{
        width: size,
        height: size,
        perspective: 1400,
        transform: `translateY(${float}px) scale(${p})`,
        filter: `drop-shadow(0 0 ${size * 0.18}px ${theme.colors.glow})`,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
          transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
        }}
      >
        {layers.map((_, i) => {
          const z = (i - depth / 2) * 3;
          return (
            <React.Fragment key={i}>
              {square(0, z, i)}
              {square(45, z, i)}
            </React.Fragment>
          );
        })}
        {/* inner ring on the front face */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            margin: "auto",
            width: size * 0.42,
            height: size * 0.42,
            borderRadius: "50%",
            border: `${size * 0.03}px solid ${theme.colors.ink}`,
            transform: `translateZ(${(depth / 2) * 3 + 1}px)`,
          }}
        />
      </div>
    </div>
  );
};

// Gyroscope of rings turning on different axes — a light 3D accent.
export const Rings3D: React.FC<{ size?: number; delay?: number }> = ({
  size = 700,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.smooth });
  const t = frame - delay;
  const rings = [0, 60, 120];
  return (
    <div style={{ width: size, height: size, perspective: 1600, opacity: p }}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
          transform: `rotateX(${62 + Math.sin(t / 40) * 6}deg) rotateZ(${t * 0.8}deg) scale(${interpolate(p, [0, 1], [0.6, 1])})`,
        }}
      >
        {rings.map((r, i) => (
          <div
            key={r}
            style={{
              position: "absolute",
              inset: i * size * 0.07,
              borderRadius: "50%",
              border: `3px solid ${i === 0 ? theme.colors.primary : theme.colors.textDim}${i === 0 ? "" : "55"}`,
              transform: `rotateY(${r + t * (0.6 + i * 0.3)}deg)`,
            }}
          />
        ))}
      </div>
    </div>
  );
};

// Gold dust with real depth: far particles are small, blurred and slow.
export const Particles3D: React.FC<{ count?: number; seed?: string }> = ({
  count = 46,
  seed = "dust",
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const z = random(`${seed}-z-${i}`); // 0 far … 1 near
        const x0 = random(`${seed}-x-${i}`) * width;
        const y0 = random(`${seed}-y-${i}`) * height;
        const speed = 0.4 + z * 1.8;
        const y = (((y0 - frame * speed) % height) + height) % height;
        const x = x0 + Math.sin(frame / (30 + i) + i) * 18 * z;
        const s = 3 + z * 11;
        const tw = 0.5 + 0.5 * Math.sin(frame / 9 + i * 1.7);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: s,
              height: s,
              borderRadius: "50%",
              background: theme.colors.primary,
              opacity: interpolate(z, [0, 1], [0.25, 0.85], clamp) * (0.6 + 0.4 * tw),
              filter: `blur(${(1 - z) * 3}px)`,
              boxShadow: `0 0 ${s * 2}px ${theme.colors.glow}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
