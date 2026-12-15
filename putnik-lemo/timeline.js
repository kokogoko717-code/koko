// Every time in the film, in seconds. Voices: voice/hook.wav, voice/end.wav (ElevenLabs, channel voice, checked by speech
// recognition) and the hadith readings from loop/hadis-putnik/voice (ar.wav 11.85 s, ru.wav 13.60 s, both checked).
export const T = {
  DUR: 35.0,
  hookPlate: [0.08, 0.7, 3.1, 3.6],   // «ТЫ ЗДЕСЬ НАВСЕГДА?» cut into the sky, held, taken back
  catchUp: [2.4, 6.0],                // the camera catches the traveller and rises behind his shoulder
  arPlate: [3.5, 4.5, 15.2, 15.7],    // the Arabic hadith on a plate in the sky, right to left
  gate: 15.6,                         // through the gate
  dawn: [16.2, 28.8],                 // the sky is carved from the horizon up during the Russian
  sun: 28.8,                          // on «путник» the sun clears the horizon
  rise: [29.0, 33.0],                 // the camera rises: the road is one line, the traveller a red dot
  endPlate: [30.0, 30.8],             // «Куда ведёт твоя дорога?»
};
export const VO = [
  ['hook', 0.3, 'Ты думаешь, ты здесь навсегда?'],
  ['ar', 3.6, ''],
  ['ru', 16.0, ''],
  ['end', 30.3, 'Куда ведёт твоя дорога?'],
];
// the subtitle bar: the Russian reading, in four pieces on its words (whisper word times + 16.0)
export const SUBS = [
  ['s1', 16.0, 17.95, 'Ибн Умар сказал:'],
  ['s2', 18.0, 22.6, '«Посланник Аллаха ﷺ'],
  ['s3', 22.65, 25.6, 'взял меня за плечо и сказал:'],
  ['s4', 25.85, 30.0, '“Будь в этом мире словно', 'чужестранец или путник”»'],
];
export const WALK = { z0: -4.0, v: 1.8 };   // the traveller: start, metres per second toward -z
