// The edit plan: everything timed in SECONDS of the original clip.
// words.json = word timings of the speech (fill from the transcript).
import wordsJson from "./words.json";

export type Word = { text: string; start: number; end: number };
export type Scene = {
  from: number;
  to: number;
  kind: "title" | "list" | "number";
  big: string; // *word* = gold hero word
  kicker?: string;
  sub?: string;
  items?: string[];
  value?: number;
  suffix?: string;
};
export type Pop = { from: number; to: number; text: string; tag?: string };

export const CLIP = "clip.mp4";
export const CLIP_SECONDS = 37.9;

export const words: Word[] = wordsJson as Word[];

// Hook in the first second (big text over the footage).
export const hook = { to: 2.4, text: "*СЛУШАЙ* ДО КОНЦА" };

// Full-screen motion cutaways (voice continues underneath).
// PLACEHOLDER content — replaced with the real meaning once the speech is transcribed.
export const scenes: Scene[] = [
  { from: 8.0, to: 11.0, kind: "title", big: "ГЛАВНАЯ *МЫСЛЬ*", kicker: "Запомни" },
  {
    from: 19.0,
    to: 23.0,
    kind: "list",
    big: "*ТРИ* ШАГА",
    items: ["Первый шаг", "Второй шаг", "Третий шаг"],
  },
  { from: 30.0, to: 33.0, kind: "number", big: "КАЖДЫЙ *ДЕНЬ*", value: 3, suffix: "×" },
];

// Pop-up cards above the speaker.
export const pops: Pop[] = [
  { from: 3.2, to: 6.6, tag: "ВАЖНО", text: "Ключевая фраза из речи" },
  { from: 14.0, to: 17.5, tag: "СОВЕТ", text: "Практический совет" },
  { from: 25.0, to: 28.5, tag: "ИТОГ", text: "Короткий вывод" },
];

// Punch-in zoom cuts on the talking head (jump-cut feel), seconds → scale.
export const zooms: { at: number; scale: number }[] = [
  { at: 0, scale: 1.0 },
  { at: 3.2, scale: 1.16 },
  { at: 6.6, scale: 1.0 },
  { at: 11.0, scale: 1.22 },
  { at: 14.0, scale: 1.08 },
  { at: 17.5, scale: 1.24 },
  { at: 23.0, scale: 1.0 },
  { at: 25.0, scale: 1.14 },
  { at: 28.5, scale: 1.26 },
  { at: 33.0, scale: 1.06 },
];
