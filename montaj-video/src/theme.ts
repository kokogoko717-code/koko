// theme.ts — single source of truth. Never inline colors/easings in components.
import { Easing } from "remotion";

export const theme = {
  colors: {
    // Warm premium: deep navy (matches the kalpak) + gold hero.
    bg: "#0B1020",
    bgAlt: "#141B33",
    primary: "#F2B84B", // gold — THE hero color, max one element per frame
    accent: "#7FB2FF",
    text: "#FFFFFF",
    textDim: "#C9D2E8",
    ink: "#0B1020",
    glow: "rgba(242, 184, 75, 0.45)",
    shadow: "rgba(5, 8, 18, 0.85)",
  },
  fonts: {
    display: "InterDisplayBlack",
    displayBold: "InterDisplayXB",
    body: "InterMedium",
    serif: "LoraItalic",
    arabic: "AmiriBold",
  },
  ease: {
    out: Easing.bezier(0.16, 1, 0.3, 1),
    inOut: Easing.bezier(0.83, 0, 0.17, 1),
    in: Easing.bezier(0.7, 0, 0.84, 0),
  },
  spring: {
    snappy: { damping: 14, stiffness: 160, mass: 0.6 },
    smooth: { damping: 20, stiffness: 90, mass: 1 },
    bouncy: { damping: 11, stiffness: 170, mass: 0.7 },
  },
  // Footage color correction: lift the flat indoor shot, warm skin, deepen navy.
  grade: {
    filter: "contrast(1.12) saturate(1.18) brightness(1.03)",
    warmOpacity: 0.16,
  },
} as const;

export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
