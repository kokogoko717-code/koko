import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { clamp, theme } from "../theme";

// Color grade above content: warm soft-light + teal shadows + top/bottom fall-off.
export const Grade: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill
      style={{
        backgroundColor: theme.colors.primary,
        mixBlendMode: "soft-light",
        opacity: theme.grade.warmOpacity,
      }}
    />
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${theme.colors.bg}AA 0%, transparent 22%, transparent 62%, ${theme.colors.bg}E6 100%)`,
      }}
    />
  </AbsoluteFill>
);

export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const noise = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        backgroundImage: noise,
        backgroundSize: "220px",
        backgroundPosition: `${(frame * 7) % 220}px ${(frame * 13) % 220}px`,
        opacity: 0.07,
        mixBlendMode: "overlay",
      }}
    />
  );
};

export const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{
      pointerEvents: "none",
      background:
        "radial-gradient(ellipse at 50% 42%, transparent 52%, rgba(0,0,0,0.42) 100%)",
    }}
  />
);

// Drifting gradient mesh — background of every motion scene.
export const BgMesh: React.FC = () => {
  const frame = useCurrentFrame();
  const d1 = Math.sin(frame / 40) * 70;
  const d2 = Math.cos(frame / 55) * 60;
  return (
    <AbsoluteFill style={{ background: theme.colors.bg, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          width: 1500,
          height: 1500,
          borderRadius: "50%",
          top: -500,
          left: -500 + d1,
          filter: "blur(60px)",
          background: `radial-gradient(circle, ${theme.colors.primary}40, transparent 62%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1300,
          height: 1300,
          borderRadius: "50%",
          bottom: -450,
          right: -450 - d2,
          filter: "blur(80px)",
          background: `radial-gradient(circle, ${theme.colors.accent}30, transparent 65%)`,
        }}
      />
    </AbsoluteFill>
  );
};

// Thin progress bar at the very top — keeps viewers to the end.
export const Progress: React.FC<{ total: number }> = ({ total }) => {
  const frame = useCurrentFrame();
  const w = interpolate(frame, [0, total], [0, 100], clamp);
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        height: 10,
        width: `${w}%`,
        background: theme.colors.primary,
        boxShadow: `0 0 24px ${theme.colors.glow}`,
      }}
    />
  );
};
