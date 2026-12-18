import React, { useMemo } from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, theme } from "../theme";
import type { Word } from "../edit";

// 8-direction hard outline + soft halo: readable over a white sweater too.
const OUTLINE = [
  [-4, -4], [4, -4], [-4, 4], [4, 4], [0, -5], [0, 5], [-5, 0], [5, 0],
]
  .map(([x, y]) => `${x}px ${y}px 0 ${theme.colors.ink}`)
  .concat([`0 10px 0 ${theme.colors.shadow}`, "0 0 40px rgba(0,0,0,0.7)"])
  .join(", ");

type Page = { words: Word[]; start: number; end: number };

// Word-synced captions: 1–3 words a page, the spoken word lights up gold
// with a pill behind it; every page enters with rise + scale + fade, staggered.
const paginate = (words: Word[]): Page[] => {
  const pages: Page[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) {
      pages.push({ words: cur, start: cur[0].start, end: cur[cur.length - 1].end });
      cur = [];
    }
  };
  words.forEach((w, i) => {
    const prev = words[i - 1];
    if (prev && (w.start - prev.end > 0.35 || /[.,!?…:;]$/.test(prev.text))) flush();
    cur.push(w);
    const chars = cur.reduce((a, x) => a + x.text.length, 0);
    if (cur.length >= 3 || chars > 13) flush();
  });
  flush();
  // keep each page on screen until the next one starts (no flicker in short gaps)
  pages.forEach((p, i) => {
    const next = pages[i + 1];
    p.end = next ? Math.min(Math.max(p.end, next.start), p.end + 0.6) : p.end + 0.5;
  });
  return pages;
};

export const Captions: React.FC<{ words: Word[]; hiddenRanges: [number, number][] }> = ({
  words,
  hiddenRanges,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pages = useMemo(() => paginate(words), [words]);
  const page = pages.find((p) => t >= p.start && t < p.end);
  if (!page) return null;
  if (hiddenRanges.some(([a, b]) => t >= a && t < b)) return null;
  const local = frame - Math.round(page.start * fps);
  // fade out only into silence; back-to-back pages swap with no blink
  const idx = pages.indexOf(page);
  const next = pages[idx + 1];
  const swaps = next && next.start - page.end < 0.1;
  const exitIn = Math.round(page.end * fps) - frame;
  const exit = swaps ? 1 : interpolate(exitIn, [0, 5], [0, 1], { ...clamp, easing: theme.ease.in });
  const chars = page.words.reduce((a, w) => a + w.text.length, 0);
  const fontSize = chars > 11 ? 90 : 104;

  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: "63%",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        gap: 22,
        opacity: exit,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -60,
          right: -60,
          top: -70,
          bottom: -70,
          zIndex: -2,
          background:
            "radial-gradient(ellipse at center, rgba(11,16,32,0.62) 0%, rgba(11,16,32,0.35) 45%, transparent 72%)",
        }}
      />
      {page.words.map((w, i) => {
        const p = spring({ frame: local - i * 3, fps, config: theme.spring.snappy });
        const active = t >= w.start && t < (page.words[i + 1]?.start ?? page.end);
        const a = spring({
          frame: frame - Math.round(w.start * fps),
          fps,
          config: theme.spring.bouncy,
        });
        const pop = active ? interpolate(a, [0, 1], [1.18, 1.08]) : 1;
        return (
          <span
            key={`${w.start}-${i}`}
            style={{
              position: "relative",
              display: "inline-block",
              fontFamily: theme.fonts.display,
              fontSize,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              textTransform: "uppercase",
              color: active ? theme.colors.ink : theme.colors.text,
              padding: "6px 18px",
              opacity: p,
              transform: `translateY(${interpolate(p, [0, 1], [46, 0])}px) scale(${interpolate(p, [0, 1], [0.8, 1]) * pop})`,
              textShadow: active ? "none" : OUTLINE,
            }}
          >
            {active && (
              <span
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: -1,
                  borderRadius: 22,
                  background: theme.colors.primary,
                  boxShadow: `0 0 50px ${theme.colors.glow}`,
                  transform: `rotate(-2deg) scale(${interpolate(a, [0, 1], [0.6, 1], clamp)})`,
                }}
              />
            )}
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
