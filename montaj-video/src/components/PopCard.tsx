import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { clamp, theme } from "../theme";
import type { Pop } from "../edit";

// Glass card that flips in on X in 3D above the speaker's head while he talks.
export const PopCard: React.FC<{ pop: Pop }> = ({ pop }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const p = spring({ frame, fps, config: theme.spring.bouncy });
  const out = interpolate(frame, [durationInFrames - 8, durationInFrames], [0, 1], {
    ...clamp,
    easing: theme.ease.in,
  });
  const float = Math.sin(frame / 18) * 5;
  const tilt = Math.sin(frame / 25) * 3;
  return (
    <div
      style={{
        position: "absolute",
        top: 150,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        perspective: 1300,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 28,
          maxWidth: 940,
          padding: "30px 44px",
          borderRadius: 36,
          background: "rgba(11,16,32,0.72)",
          backdropFilter: "blur(18px)",
          border: `2px solid ${theme.colors.primary}88`,
          boxShadow: `0 50px 90px -30px rgba(0,0,0,0.8), 0 0 60px ${theme.colors.glow}`,
          opacity: p * (1 - out),
          transform: `translateY(${float - out * 60}px) rotateX(${interpolate(p, [0, 1], [-80, tilt])}deg) scale(${interpolate(p, [0, 1], [0.7, 1]) * (1 - out * 0.15)})`,
        }}
      >
        {pop.tag && (
          <div
            style={{
              fontFamily: theme.fonts.display,
              fontSize: 40,
              color: theme.colors.ink,
              background: theme.colors.primary,
              borderRadius: 18,
              padding: "10px 20px",
              whiteSpace: "nowrap",
            }}
          >
            {pop.tag}
          </div>
        )}
        <div
          style={{
            fontFamily: theme.fonts.displayBold,
            fontSize: 56,
            lineHeight: 1.1,
            color: theme.colors.text,
          }}
        >
          {pop.text}
        </div>
      </div>
    </div>
  );
};
