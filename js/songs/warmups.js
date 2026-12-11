// Daily warm-ups for the left hand (and reading strings): played through the same lesson steps as a song
// (Listen, Slowly, In time). Not a song: `exercise: true` keeps it off the song list; the Daily practice
// screen links to it. Even pace (0.7 s per note), written as note keys from js/notes.js.
export default {
  id: 'warmups',
  exercise: true,
  title: 'تمارين',
  titleEn: 'Warm-ups',
  artist: '',
  part: 'Exercise',
  maqam: 'Bayati on Re',
  versionLabel: 'Exercise',
  versions: [
    {
      id: 'open-strings', name: 'Open strings', paced: true,
      about: 'Right hand and reading strings: pick each open string, thinnest to thickest and back.',
      lines: [['do', 'do', 'sol', 'sol'], ['re', 're', 'laL', 'laL'], ['laL', 're', 'sol', 'do']],
    },
    {
      // FINGERS_WHOLE (2026-12-12, teaching critique F3: the first left-hand exercise asked for the half-flat مي, and his
      // finger 1 went where every method puts it first, a whole step up: مي♮, "half-flat" six times): finger 1 a whole step
      // (Abu Rami's ruler, 3 cm), finger 2 a half step more. The half-flat comes with بياتي (version 'mi-half').
      id: 'fingers', name: 'Fingers', paced: true,
      about: 'Left hand: open string, finger 1 (a whole step up), finger 2 and back, on strings 3, 2 and 1.',
      lines: [['re', 'miN', 'fa', 'miN', 're'], ['sol', 'la', 'si', 'la', 'sol'], ['do', 'reH', 'do']],
    },
    {
      id: 'mi-half', name: 'مي♮ and مي½♭', paced: true,
      about: 'Finger 1 on string 3: مي♮ (a whole step), then slide back half a line to مي½♭, the note of بياتي. Hear the difference.',
      lines: [['re', 'miN', 'mi', 're'], ['miN', 'mi', 'miN', 'mi'], ['re', 'mi', 'fa', 'mi', 're']],
    },
    {
      id: 'four-fingers', name: 'Four fingers', paced: true,
      about: 'Left hand: fingers 1-2-3-4 on string 3 (ري مي♮ فا فا# صول) and string 2 (صول لا سي♭ سي♮ دو). Keep each finger down until the next one plays.',
      lines: [['re', 'miN', 'fa', 'faS', 'solF4'], ['solF4', 'faS', 'fa', 'miN', 're'], ['sol', 'la', 'siB', 'siN', 'doF4'], ['doF4', 'siN', 'siB', 'la', 'sol']],
    },
    {
      id: 'bayati', name: 'Bayati scale', paced: true,
      about: 'The scale of حب إيه and أحب الليل: ري to the high ري and back. مي is half-flat.',
      lines: [['re', 'mi', 'fa', 'sol'], ['la', 'si', 'do', 'reH'], ['reH', 'do', 'si', 'la'], ['sol', 'fa', 'mi', 're']],
    },
  ],
};
