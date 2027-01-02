import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { getMidiPitch } from "./getMidiPitch.mjs";

const TICKS_PER_QUARTER = 24;
const TICKS_PER_BAR = 3 * TICKS_PER_QUARTER;
const TRANSCRIPTION_SHA256 = "f598d7c5a1bb8ea9203b8ba35086fd88eb01e095ab1ec8910f9d2a1c344d9c45";

const THEME_A = `
  C5/4~ C5/8 B4 C5 D5 C5 B4 A4 |
  C5/8 C5 A4 C5/4~ C5/8 B4 C5 |
  A4 G4 E4 F4 G4/2~ |
  G4 F4 E4 D4 E4 F4 G4 A4 G4/4~ |
  G4/4~ G4 A4 B4 A4 G4 F4 E4 D4 |
  E4 D4 C4/8~ C4/8 C4 D4 E4/8 F4/8 |
  D4/4 G4/2~ |
  G4/2~ G4/8 r/8 |
  D5/4~ D5/8. C5 B4 A4 B4 C5 |
  D5 C5 B4/8~ B4 C5 B4 A4 C5 B4 A4 F4~ |
  F4/8 F4 F4 F4/8 A4/8 C5 A4 B4 G4 |
  F4/8 F4 F4 F4/8 A4/8 B4 G4 A4 F4 |
  D4/8 D4 C4 D4/4~ D4/8 D4 D4 |
  D4/8 F4/8 A4 F4 G4 E4 D4/8 D4 C4 |
  D4/4~ D4/8 D4 C4 D4/8 E4 F4 |
  G4/2~ G4 F4 E4 D4 |
  C4/8`;

const THEME_B = `
  Bb4/4~ Bb4 A4 G4 F4 Bb4 C5 A4 G4 |
  Bb4/8 A4 G4 Bb4/4 A4 Bb4 A4 G4~ |
  G4/4~ G4 F4 E4 D4 E4/4~ |
  E4/4 r/8 Bb4/8 C5/8 Db5/8~ |
  Db5/8 Db5/4 Db5/8 Db5/8 Db5/8 |
  Db5/8t Db5/8t Db5/8t Db5/8 C5 Bb4 Db5/8 C5 Bb4 |
  Db5 C5 Bb4 Ab4 G4 F4 E4/8~ E4/4~ |
  E4/2~ E4/8 r/8 |
  D4/4. E4/8 D4 E4 F4/8~ |
  F4/4 G4/8 Ab4/8 F4/8t G4/8t E4/8t |
  D4 E4 D4 C4~ C4/8 Bb3/8~ Bb3/4~ |
  Bb3 C4 Bb3 C4 D4 E4 D4 C4 D4 C4 Bb3 Ab3 |
  Bb3 Ab3 G3/8~ G3/8 F3/8~ F3/4~ |
  F3/4~ F3 G3 F3 Eb3~ Eb3/4~ |
  Eb3/4 F3 Eb3 F3 Db3~ Db3/4~ |
  Db3/4~ Db3 Db3 Eb3 Db3 F3 Eb3 Db3 C3~ |
  C3/4`;

const FINALE_BRIDGE_AND_E_MAJOR = `
  Bb4 Ab4 G4/8~ G4/2~ |
  G4/2 r/8 D5/8~ |
  D5/4. E5/8~ E5/4 |
  D5 E5 F5/8~ F5/4 G5/8 B5/8~ |
  B5/4~ B5 A5 G#5 F#5 G#5 A5 B5 C6 |
  B5/4~ B5 C6 D6 C6 B5 A5 G#5 F#5 |
  G#5 A5 B5/8~ B5 C6 D6 C6 B5 A5 G#5 F#5 |
  G#5 F#5 E5/8~ E5/4 D5 C5 D5 E5~ |
  E5/2 F5 G5 F5 E5~ |
  E5/2 D5 C5 D5 E5~ |
  E5/2 F#5 G#5 F#5 E5~ |
  E5/2 D5 E5 D5 C5~ |
  C5/8`;

const FINALE_LOWER_VOICE = `
  r/2. |
  r/2. |
  r/2. |
  r/2 D5/8 G#5/8~ |
  G#5/4~ G#5 F#5 E5 D5 E5 F#5 G#5 A5 |
  G#5/4~ G#5 A5 B5 A5 G#5 F#5 E5 D5 |
  E5 F#5 G#5/8~ G#5 A5 B5 A5 G#5 F#5 E5 D5 |
  E5 D5 B4/8~ B4/4 A4 G4 A4 B4~ |
  B4/2 C5 D5 C5 B4~ |
  B4/2 A4 G4 A4 B4~ |
  B4/2 C#5 D#5 C#5 B4~ |
  B4/2 A4 B4 A4 G4~ |
  G4/8`;

const CLOSING_RUN = `
  r/8 Db6/16t C6/16t Bb5/16t~ Bb5/4~ Bb5/16t Ab5/16t Gb5/16t F5/16t Eb5/16t Db5/16t |
  C5/8`;

const SNARE_RITORNELLO = [12, 4, 4, 4, 12, 4, 4, 4, 12, 12, 12, 4, 4, 4, 12, 4, 4, 4, 4, 4, 4, 4, 4, 4];

const OSTINATO_RITORNELLO = [
  { tick: 0, ticks: 20, pitches: ["C3", "G3"], pan: 0 },
  { tick: 24, ticks: 20, pitches: ["G3", "G4"], pan: -0.35 },
  { tick: 48, ticks: 20, pitches: ["G2", "G3"], pan: 0.35 },
  { tick: 72, ticks: 20, pitches: ["C3", "G3"], pan: 0 },
  { tick: 96, ticks: 20, pitches: ["G3", "G4"], pan: -0.35 },
  { tick: 120, ticks: 10, pitches: ["G2", "G3"], pan: 0.35 },
  { tick: 132, ticks: 10, pitches: ["G3"], pan: 0.35 },
];

const DURATION_TICKS = { "2.": 72, 2: 48, "4.": 36, 4: 24, "8.": 18, 8: 12, "8t": 8, 16: 6, "16t": 4 };
const NATURAL_NOTES = [0, 2, 4, 5, 7, 9, 11];

function parseLine(line) {
  const notes = [];
  const bars = line.trim().split("|");
  let tick = 0;
  let tied;
  bars.forEach((bar, barIndex) => {
    const barStart = tick;
    for (const token of bar.trim().split(/\s+/)) {
      const match = /^(r|[A-G][#b]?\d)(?:\/(2\.|2|4\.|4|8\.|8t|8|16t|16))?(~?)$/.exec(token);
      assert(match, `Unreadable note: ${token}`);
      const [, name, duration = "16", tie] = match;
      const ticks = DURATION_TICKS[duration];
      if (name === "r") {
        assert(!tied, `Tie into a rest in bar ${barIndex + 1}`);
      } else if (tied) {
        assert.equal(getMidiPitch(name), tied.pitch, `Tie between different pitches in bar ${barIndex + 1}`);
        tied.ticks += ticks;
      } else {
        notes.push({ tick, ticks, pitch: getMidiPitch(name) });
      }
      tied = tie ? notes.at(-1) : undefined;
      tick += ticks;
    }
    if (barIndex < bars.length - 1) assert.equal(tick - barStart, TICKS_PER_BAR, `Bar ${barIndex + 1} length`);
  });
  assert(!tied, "Tie left open");
  return notes;
}

const themeA = parseLine(THEME_A);
const themeB = parseLine(THEME_B);
const finaleBridge = parseLine(FINALE_BRIDGE_AND_E_MAJOR);
const finaleLowerVoice = parseLine(FINALE_LOWER_VOICE);
const closingRun = parseLine(CLOSING_RUN);
const finaleLine = [
  ...themeB.filter((note) => note.tick < 12 * TICKS_PER_BAR).map((note) => ({ ...note, pitch: note.pitch + 12 })),
  ...finaleBridge.map((note) => ({ ...note, tick: note.tick + 12 * TICKS_PER_BAR })),
];
const snareHits = SNARE_RITORNELLO.map((ticks, index) => ({
  ticks,
  tick: SNARE_RITORNELLO.slice(0, index).reduce((sum, value) => sum + value, 0),
}));

function assertTranscription() {
  const pitches = (notes) => notes.map((note) => note.pitch);
  const longestRun = (notes, pitch) =>
    notes.reduce(
      ({ streak, longest }, note) => {
        const next = note.pitch === pitch ? streak + 1 : 0;
        return { streak: next, longest: Math.max(longest, next) };
      },
      { streak: 0, longest: 0 },
    ).longest;
  assert.equal(themeA[0].pitch, getMidiPitch("C5"));
  assert.equal(Math.max(...pitches(themeA)), getMidiPitch("D5"));
  assert.equal(Math.min(...pitches(themeA)), getMidiPitch("C4"));
  assert(themeA.every((note) => NATURAL_NOTES.includes(note.pitch % 12)));
  assert.deepEqual(themeA.at(-1), { tick: 16 * TICKS_PER_BAR, ticks: 12, pitch: getMidiPitch("C4") });
  assert.equal(themeB[0].pitch, getMidiPitch("Bb4"));
  assert.equal(Math.max(...pitches(themeB)), getMidiPitch("Db5"));
  assert.equal(Math.min(...pitches(themeB)), getMidiPitch("C3"));
  assert.equal(longestRun(themeB, getMidiPitch("Db5")), 9);
  assert.deepEqual(themeB.at(-1), { tick: 16 * TICKS_PER_BAR - 6, ticks: 30, pitch: getMidiPitch("C3") });
  assert.equal(snareHits.length, 24);
  assert.equal(snareHits.at(-1).tick + snareHits.at(-1).ticks, 2 * TICKS_PER_BAR);
  assert.equal(finaleBridge.find((note) => note.pitch === getMidiPitch("G4")).ticks, 4.5 * TICKS_PER_QUARTER);
  assert.equal(finaleBridge.filter((note) => note.pitch === getMidiPitch("E5") && note.ticks === 54).length, 4);
  assert.deepEqual(finaleBridge.at(-1), { tick: 12 * TICKS_PER_BAR - 6, ticks: 18, pitch: getMidiPitch("C5") });
  for (const lower of finaleLowerVoice) {
    const upper = finaleBridge.find((note) => note.tick === lower.tick);
    assert.equal(upper?.ticks, lower.ticks);
    assert([3, 4, 5].includes(upper.pitch - lower.pitch));
  }
  assert.deepEqual(closingRun.at(-1), { tick: TICKS_PER_BAR, ticks: 12, pitch: getMidiPitch("C5") });
  const digest = createHash("sha256")
    .update(JSON.stringify([themeA, themeB, finaleBridge, finaleLowerVoice, closingRun, snareHits]))
    .digest("hex");
  assert.equal(digest, TRANSCRIPTION_SHA256, "Transcription changed");
}

assertTranscription();

export const boleroTranscription = {
  ticksPerQuarter: TICKS_PER_QUARTER,
  ticksPerBar: TICKS_PER_BAR,
  themeA,
  themeB,
  finaleLine,
  finaleLowerVoice,
  closingRun,
  snareHits,
  ostinato: OSTINATO_RITORNELLO,
};
