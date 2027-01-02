const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTALS = { "#": 1, b: -1 };

export function getMidiPitch(name) {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d)$/.exec(name);
  return 12 * (Number(octave) + 1) + SEMITONES[letter] + (ACCIDENTALS[accidental] ?? 0);
}
