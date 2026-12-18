// The edit plan: everything timed in SECONDS of the original clip.
// words.json = Kyrgyz word timings of the speech (vidIQ transcript, corrected).
import wordsJson from "./words.json";

export type Word = { text: string; start: number; end: number };
export type Scene = {
  from: number;
  to: number;
  kind: "title" | "list" | "dua" | "rings";
  big: string; // *word* = gold hero word
  kicker?: string;
  sub?: string;
  items?: { text: string; at: number }[]; // list: each item lights up at `at` (s)
  ar?: { text: string; at: number }[]; // dua: Arabic words lit in sync
  translit?: string;
  source?: string;
};
export type Pop = { from: number; to: number; text: string; tag?: string };

export const CLIP = "clip.mp4";
export const CLIP_SECONDS = 37.9;

export const words: Word[] = wordsJson as Word[];

// Hook in the first seconds — before the speech starts (0.5–3.3 s).
export const hook = { to: 3.3, text: "ҮЙДӨН ЧЫГАРДА *БУЛ* ДУБАНЫ ОКУ" };

// Dua on leaving home: Abu Dawud 5095, at-Tirmidhi 3426 (sahih).
export const scenes: Scene[] = [
  {
    from: 7.0,
    to: 13.85,
    kind: "dua",
    big: "",
    kicker: "Үйдөн чыгуудагы дуба",
    ar: [
      { text: "بِسْمِ", at: 7.16 },
      { text: "اللَّهِ،", at: 7.6 },
      { text: "تَوَكَّلْتُ", at: 8.18 },
      { text: "عَلَى", at: 9.18 },
      { text: "اللَّهِ،", at: 9.7 },
      { text: "وَلَا", at: 10.54 },
      { text: "حَوْلَ", at: 10.74 },
      { text: "وَلَا", at: 11.38 },
      { text: "قُوَّةَ", at: 12.0 },
      { text: "إِلَّا", at: 12.42 },
      { text: "بِاللَّهِ", at: 12.92 },
    ],
    translit: "Бисмиллахи, таваккалту алаллахи, ла хаула ва ла куввата илла биллах",
    source: "Абу Дауд 5095 · ат-Тирмизи 3426",
  },
  {
    from: 13.85,
    to: 21.8,
    kind: "list",
    big: "*МААНИСИ*",
    items: [
      { text: "Аллахтын аты менен", at: 14.76 },
      { text: "Аллахка таяндым", at: 16.6 },
      { text: "Күч да, кубат да — бир гана Аллахта", at: 18.24 },
    ],
  },
  {
    from: 29.75,
    to: 32.2,
    kind: "rings",
    big: "АР БИР КҮНҮБҮЗ *БЕРЕКЕЛҮҮ* БОЛСУН",
  },
];

// Pop-up cards above the speaker.
export const pops: Pop[] = [
  { from: 3.5, to: 6.8, tag: "ДУБА", text: "Үйдөн чыкканда — 3 секунд" },
  { from: 26.4, to: 29.6, tag: "ПАЙДАСЫ", text: "Аллах өз коргоосуна алат" },
  { from: 32.5, to: 37.6, tag: "БӨЛҮШ", text: "Жакындарыңызга жөнөтүңүз" },
];

// Punch-in zoom cuts on the talking head, seconds → scale.
export const zooms: { at: number; scale: number }[] = [
  { at: 0, scale: 1.0 },
  { at: 3.38, scale: 1.14 },
  { at: 5.14, scale: 1.26 },
  { at: 22.06, scale: 1.08 },
  { at: 24.34, scale: 1.2 },
  { at: 26.52, scale: 1.04 },
  { at: 32.38, scale: 1.16 },
  { at: 34.46, scale: 1.28 },
];
