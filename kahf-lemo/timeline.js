// Every time in the film, in seconds. Voices in voice/: hook, r10, r17, r25, end (ElevenLabs, channel voice
// XCV7OOxwKwPMAdSwpD4R; Russian = Kuliev's translation of meanings, word for word) and ar25 (Mishary Alafasy, 18:25, md5 checked).
export const T = {
  DUR: 40.0,
  hookPlate: [0.08, 0.7, 4.7, 5.2],    // «ПРОСПАЛИ 309 ЛЕТ?» cut into the night sky
  arrive: 14.4,                       // the camera has reached the cave mouth and the dog
  lapse: [14.9, 22.4],                // days pass: the sun swings right of the cave at rising, left at setting (18:17)
  count: [15.0, 30.6],                // the years counter: 0 → 309
  arPlate: [22.3, 23.0, 31.0, 31.5],  // the Arabic of 18:25 in the sky (Alafasy)
  dawn: [31.0, 38.0],                 // they wake: the sky is carved from the horizon up
  rise: [34.4, 38.5],                 // the camera rises: the mountain, the cave, the path
  endPlate: [34.7, 35.5],             // «Прочитаешь аль-Кахф в пятницу?»
};
export const VO = [
  ['hook', 0.3], ['r10', 5.3], ['r17', 15.0], ['ar25', 22.6], ['r25', 31.4], ['end', 35.1],
];
// the subtitle bar (Kuliev, word for word), split on his punctuation
export const SUBS = [
  ['s1', 5.3, 8.5, 'Вот юноши укрылись в пещере', 'и сказали:'],
  ['s2', 8.55, 14.4, '«Господь наш! Даруй нам от Себя', 'милость и устрой наше дело', 'наилучшим образом»'],
  ['s3', 15.0, 18.6, 'Ты увидел бы, что солнце на восходе', 'уклонялось от их пещеры вправо,'],
  ['s4', 18.65, 22.1, 'а на закате отворачивалось', 'от них влево.'],
  ['s5', 31.4, 34.7, 'Они провели в пещере', 'триста лет и ещё девять.'],
];
export const LABELS = [
  [5.3, 14.4, 'Коран 18:10'], [15.0, 22.1, 'Коран 18:17'], [22.6, 34.7, 'Коран 18:25 · чтение: Мишари аль-Афаси'],
];
