import assert from "node:assert/strict";
import { boleroTranscription } from "./bolero/boleroTranscription.mjs";
import { getMidiPitch } from "./bolero/getMidiPitch.mjs";
import { masterTrack } from "./bolero/masterTrack.mjs";
import { publishTrack } from "./bolero/publishTrack.mjs";

const SAMPLE_RATE = 44100;
const QUARTERS_PER_MINUTE = 86;
const {
  ticksPerQuarter: TICKS_PER_QUARTER,
  ticksPerBar: TICKS_PER_BAR,
  themeA,
  themeB,
  finaleLine,
  finaleLowerVoice,
  closingRun,
  snareHits,
  ostinato,
} = boleroTranscription;
const SAMPLES_PER_TICK = (60 / QUARTERS_PER_MINUTE / TICKS_PER_QUARTER) * SAMPLE_RATE;
const LEAD_IN_SAMPLES = Math.round(0.06 * SAMPLE_RATE);
const TOTAL_BARS = 124;

const totalSamples = LEAD_IN_SAMPLES + Math.ceil(TOTAL_BARS * TICKS_PER_BAR * SAMPLES_PER_TICK);
const left = new Float32Array(totalSamples);
const right = new Float32Array(totalSamples);
const reverbSend = new Float32Array(totalSamples);
const echoSend = new Float32Array(totalSamples);
const sampleAt = (bar, tick = 0) => LEAD_IN_SAMPLES + Math.round((bar * TICKS_PER_BAR + tick) * SAMPLES_PER_TICK);
const samplesIn = (ticks) => Math.round(ticks * SAMPLES_PER_TICK);
const seconds = (value) => Math.round(value * SAMPLE_RATE);

function createNoise(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2147483648 - 1;
  };
}
const noise = createNoise(0x626f6c65);

const lowPassed = (hertz, cutoff) => 1 / Math.sqrt(1 + (hertz / cutoff) ** 4);
const TIMBRES = {
  sine: { partials: 1, level: () => 1 },
  sub: { partials: 8, level: (harmonic, hertz) => (1 / harmonic) * lowPassed(hertz, 500) },
  flute: { partials: 5, level: (harmonic) => [1, 0.32, 0.1, 0.04, 0.015][harmonic - 1] },
  hollow: {
    partials: 15,
    level: (harmonic, hertz) => (harmonic % 2 ? 1 / harmonic : 0.06 / harmonic) * lowPassed(hertz, 2400),
  },
  reed: {
    partials: 24,
    level: (harmonic, hertz) =>
      (1 / harmonic) * (1 + 1.6 * Math.exp(-(((hertz - 560) / 280) ** 2))) * lowPassed(hertz, 1900),
  },
  glass: {
    partials: 8,
    level: (harmonic, hertz) => [1, 0.42, 0.06, 0.24, 0.03, 0.1, 0.02, 0.05][harmonic - 1] * lowPassed(hertz, 7000),
  },
  brass: { partials: 40, level: (harmonic, hertz) => (1 / harmonic) * lowPassed(hertz, 2300) },
  saw: { partials: 48, level: (harmonic, hertz) => (1 / harmonic) * lowPassed(hertz, 3400) },
  pluck: { partials: 32, level: (harmonic, hertz) => (1 / harmonic) * lowPassed(hertz, 2600) },
  muted: { partials: 8, level: (harmonic, hertz) => (1 / harmonic) * lowPassed(hertz, 420) },
  pad: { partials: 16, level: (harmonic, hertz) => (1 / harmonic) * lowPassed(hertz, 800) },
};
const TABLE_LENGTH = 4096;
const HIGHEST_PARTIAL_HERTZ = 15000;
const wavetables = new Map();

function wavetable(timbre, pitch) {
  const key = `${timbre}:${Math.round(pitch)}`;
  const cached = wavetables.get(key);
  if (cached) return cached;
  const hertz = 440 * 2 ** ((Math.round(pitch) - 69) / 12);
  const { partials, level } = TIMBRES[timbre];
  const count = Math.max(1, Math.min(partials, Math.floor(HIGHEST_PARTIAL_HERTZ / hertz)));
  const levels = Array.from({ length: count }, (_, index) => level(index + 1, (index + 1) * hertz));
  const power = Math.sqrt(levels.reduce((sum, value) => sum + value * value, 0));
  const table = new Float32Array(TABLE_LENGTH + 1);
  for (let index = 0; index <= TABLE_LENGTH; index++) {
    let value = 0;
    for (let harmonic = 1; harmonic <= count; harmonic++)
      value += levels[harmonic - 1] * Math.sin((2 * Math.PI * harmonic * index) / TABLE_LENGTH);
    table[index] = value / power;
  }
  wavetables.set(key, table);
  return table;
}

function playTone({
  timbre,
  pitch,
  first,
  samples,
  level,
  pan = 0,
  attack = 0.01,
  release = 0.06,
  halfLife,
  mutedHalfLife,
  vibratoCents = 0,
  cents = 0,
  phase = 0,
  reverb = 0,
  echo = 0,
}) {
  const hertz = 440 * 2 ** ((pitch - 69) / 12 + cents / 1200);
  const table = wavetable(timbre, pitch);
  const muted = mutedHalfLife ? wavetable("muted", pitch) : undefined;
  const step = (hertz * TABLE_LENGTH) / SAMPLE_RATE;
  const attackSamples = Math.max(1, seconds(attack));
  const releaseSamples = Math.max(1, seconds(release));
  const length = Math.min(samples + releaseSamples, totalSamples - first);
  const decayPerSample = halfLife ? 0.5 ** (1 / seconds(halfLife)) : 1;
  const mutePerSample = mutedHalfLife ? 0.5 ** (1 / seconds(mutedHalfLife)) : 1;
  const leftLevel = level * Math.cos(((pan + 1) * Math.PI) / 4);
  const rightLevel = level * Math.sin(((pan + 1) * Math.PI) / 4);
  const vibratoDepth = 2 ** (vibratoCents / 1200) - 1;
  const vibratoRate = (2 * Math.PI * 5.1) / SAMPLE_RATE;
  const vibratoRamp = seconds(0.3);
  let position = (phase % 1) * TABLE_LENGTH;
  let decay = 1;
  let brightness = 1;
  for (let index = 0; index < length; index++) {
    let envelope = decay;
    if (index < attackSamples) envelope *= 0.5 - 0.5 * Math.cos((Math.PI * index) / attackSamples);
    if (index >= samples) envelope *= 0.5 + 0.5 * Math.cos((Math.PI * (index - samples)) / releaseSamples);
    const whole = position | 0;
    const fraction = position - whole;
    let value = table[whole] + (table[whole + 1] - table[whole]) * fraction;
    if (muted) {
      const mutedValue = muted[whole] + (muted[whole + 1] - muted[whole]) * fraction;
      value = mutedValue + (value - mutedValue) * brightness;
      brightness *= mutePerSample;
    }
    value *= envelope;
    const at = first + index;
    left[at] += value * leftLevel;
    right[at] += value * rightLevel;
    reverbSend[at] += value * level * reverb;
    echoSend[at] += value * level * echo;
    decay *= decayPerSample;
    position += vibratoDepth
      ? step * (1 + vibratoDepth * Math.min(1, index / vibratoRamp) * Math.sin(index * vibratoRate))
      : step;
    if (position >= TABLE_LENGTH) position -= TABLE_LENGTH;
  }
}

function biquad(kind, hertz, quality = Math.SQRT1_2) {
  const omega = (2 * Math.PI * hertz) / SAMPLE_RATE;
  const cosine = Math.cos(omega);
  const alpha = Math.sin(omega) / (2 * quality);
  const feedForward =
    kind === "lowpass"
      ? [(1 - cosine) / 2, 1 - cosine, (1 - cosine) / 2]
      : [(1 + cosine) / 2, -(1 + cosine), (1 + cosine) / 2];
  const [b0, b1, b2] = feedForward.map((value) => value / (1 + alpha));
  const a1 = (-2 * cosine) / (1 + alpha);
  const a2 = (1 - alpha) / (1 + alpha);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (input) => {
    const output = b0 * input + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = input;
    y2 = y1;
    y1 = output;
    return output;
  };
}

function playNoise({ first, duration, level, pan = 0, highpass, lowpass, halfLife, attack = 0.001, reverb = 0 }) {
  const removeLows = biquad("highpass", highpass);
  const removeHighs = biquad("lowpass", lowpass);
  const attackSamples = Math.max(1, seconds(attack));
  const length = Math.min(seconds(duration), totalSamples - first);
  const fadeSamples = Math.round(length * 0.25);
  const decayPerSample = 0.5 ** (1 / seconds(halfLife));
  const leftLevel = level * Math.cos(((pan + 1) * Math.PI) / 4);
  const rightLevel = level * Math.sin(((pan + 1) * Math.PI) / 4);
  let decay = 1;
  for (let index = 0; index < length; index++) {
    let envelope = decay;
    if (index < attackSamples) envelope *= 0.5 - 0.5 * Math.cos((Math.PI * index) / attackSamples);
    if (index >= length - fadeSamples) envelope *= 0.5 - 0.5 * Math.cos((Math.PI * (length - index)) / fadeSamples);
    const value = removeHighs(removeLows(noise())) * envelope;
    const at = first + index;
    left[at] += value * leftLevel;
    right[at] += value * rightLevel;
    reverbSend[at] += value * level * reverb;
    decay *= decayPerSample;
  }
}

function playSnare({ first, level, brightness, reverb = 0.22 }) {
  playNoise({ first, duration: 0.16, level, pan: -0.1, highpass: 1100, lowpass: brightness, halfLife: 0.022, reverb });
  playTone({
    timbre: "sine",
    pitch: getMidiPitch("G3"),
    first,
    samples: seconds(0.05),
    level: level * 0.45,
    pan: -0.1,
    attack: 0.001,
    release: 0.04,
    halfLife: 0.016,
    reverb,
  });
}

function playHat({ first, level }) {
  playNoise({ first, duration: 0.07, level, pan: 0.3, highpass: 7000, lowpass: 11500, halfLife: 0.01, reverb: 0.1 });
}

function playCrash({ first, level }) {
  for (const pan of [-0.6, 0.6])
    playNoise({
      first,
      duration: 2.6,
      level,
      pan,
      highpass: 3800,
      lowpass: 10500,
      halfLife: 0.42,
      attack: 0.003,
      reverb: 0.4,
    });
}

function playKick({ first, level }) {
  const length = Math.min(seconds(0.34), totalSamples - first);
  const attackSamples = seconds(0.0015);
  const fadeSamples = seconds(0.04);
  let phase = 0;
  for (let index = 0; index < length; index++) {
    const time = index / SAMPLE_RATE;
    phase += (2 * Math.PI * (46 + 105 * Math.exp(-time / 0.03))) / SAMPLE_RATE;
    let envelope = Math.exp(-time / 0.11);
    if (index < attackSamples) envelope *= index / attackSamples;
    if (index >= length - fadeSamples) envelope *= 0.5 - 0.5 * Math.cos((Math.PI * (length - index)) / fadeSamples);
    const value = Math.sin(phase) * envelope * level * Math.SQRT1_2;
    left[first + index] += value;
    right[first + index] += value;
  }
}

const STAGE_FIRST_BARS = [0, 20, 38, 56, 74, 92, 110, 118];
const E_MAJOR_STAGE = 6;
const TUTTI_STAGE = 7;
const COLLAPSE_BAR = 122;
const FINAL_BAR = 123;
const SNARE_LEVELS = [0.85, 0.95, 1.12, 1.3, 1.5, 1.7, 1.82, 2];
const SNARE_BRIGHTNESS = [5200, 5600, 6200, 6800, 7600, 8400, 9000, 9600];
const ARPEGGIOS = {
  open: ["C4", "G4", "C5", "G4", "C5", "G4"],
  major: ["C4", "G4", "C5", "E5", "C5", "G4"],
};

function playPluck({ bar, tick, ticks, pitch, level, pan }) {
  playTone({
    timbre: "pluck",
    pitch,
    first: sampleAt(bar, tick),
    samples: samplesIn(ticks),
    level,
    pan,
    attack: 0.003,
    release: 0.09,
    halfLife: 0.16,
    mutedHalfLife: 0.05,
    reverb: 0.22,
  });
}

function playRitornello(firstBar) {
  const stage = STAGE_FIRST_BARS.findLastIndex((stageFirstBar) => firstBar >= stageFirstBar);
  const key = stage === E_MAJOR_STAGE ? 4 : 0;
  for (const hit of snareHits) {
    const accent = hit.ticks === 12 ? 1 : 0.5 + 0.2 * ((hit.tick % 12) / 8);
    playSnare({
      first: sampleAt(firstBar, hit.tick),
      level: SNARE_LEVELS[stage] * accent,
      brightness: SNARE_BRIGHTNESS[stage],
    });
  }
  for (const beat of ostinato) {
    for (const name of beat.pitches)
      playPluck({
        bar: firstBar,
        tick: beat.tick,
        ticks: beat.ticks,
        pitch: getMidiPitch(name) + key,
        level: 0.5,
        pan: beat.pan,
      });
    const offBeat = beat.tick % TICKS_PER_BAR >= TICKS_PER_QUARTER;
    if (stage >= 2 && offBeat)
      for (const name of beat.pan < 0 ? ["E4", "C5"] : ["C4", "E4"])
        playPluck({
          bar: firstBar,
          tick: beat.tick,
          ticks: beat.ticks,
          pitch: getMidiPitch(name) + key,
          level: 0.3,
          pan: beat.pan,
        });
  }
  for (const bar of [firstBar, firstBar + 1]) {
    const second = bar > firstBar;
    if (stage >= 1) {
      const kicks = [
        { tick: 0, level: 1 },
        ...(stage >= 3 ? [{ tick: 48, level: 0.75 }] : []),
        ...(stage >= 4 ? [{ tick: 24, level: 0.75 }] : []),
        ...(stage >= 5 && second ? [{ tick: 60, level: 0.6 }] : []),
      ];
      for (const kick of kicks) playKick({ first: sampleAt(bar, kick.tick), level: 0.95 * kick.level });
      const bass = second
        ? [
            { tick: 0, ticks: 30, name: "C2" },
            { tick: 48, ticks: 9, name: "G1" },
            { tick: 60, ticks: 9, name: "G1" },
          ]
        : [
            { tick: 0, ticks: 30, name: "C2" },
            { tick: 48, ticks: 20, name: "G1" },
          ];
      for (const note of bass)
        playTone({
          timbre: "sub",
          pitch: getMidiPitch(note.name) + key,
          first: sampleAt(bar, note.tick),
          samples: samplesIn(note.ticks),
          level: 0.45,
          attack: 0.008,
          release: 0.07,
        });
    }
    if (stage >= 2)
      for (let tick = 0; tick < TICKS_PER_BAR; tick += 12) {
        const offBeat = tick % TICKS_PER_QUARTER === 12;
        if (offBeat || stage >= 4) playHat({ first: sampleAt(bar, tick), level: offBeat ? 0.26 : 0.14 });
      }
    if (stage >= 3) {
      const arpeggio = stage === 3 || stage === 5 ? ARPEGGIOS.open : ARPEGGIOS.major;
      arpeggio.forEach((name, index) =>
        playTone({
          timbre: "glass",
          pitch: getMidiPitch(name) + key + (stage === TUTTI_STAGE ? 12 : 0),
          first: sampleAt(bar, index * 12),
          samples: samplesIn(8),
          level: 0.17,
          pan: index % 2 ? 0.5 : -0.5,
          attack: 0.002,
          release: 0.12,
          halfLife: 0.09,
          reverb: 0.25,
          echo: 0.3,
        }),
      );
    }
  }
  if (stage >= 3)
    for (const name of stage >= 5 ? ["C3", "G3", "C4", "G4"] : ["C3", "G3", "C4"])
      for (const side of [-1, 1])
        playTone({
          timbre: "pad",
          pitch: getMidiPitch(name) + key,
          first: sampleAt(firstBar),
          samples: samplesIn(2 * TICKS_PER_BAR),
          level: 0.1,
          pan: side * 0.7,
          cents: side * 6,
          phase: side * 0.19 + 0.3,
          attack: 0.35,
          release: 0.5,
          reverb: 0.3,
        });
  if (stage >= 4 && STAGE_FIRST_BARS.includes(firstBar)) playCrash({ first: sampleAt(firstBar), level: 0.48 });
}

const FLUTE_OVERTONE = { timbre: "flute", attack: 0.02, reverb: 0.35 };
const PASSES = [
  {
    name: "A, soft sine lead",
    firstBar: 4,
    line: themeA,
    voices: [{ timbre: "flute", level: 0.5, vibratoCents: 5, attack: 0.025, reverb: 0.4, echo: 0.12 }],
  },
  {
    name: "A, hollow reed lead with kick and sub bass",
    firstBar: 22,
    line: themeA,
    voices: [{ timbre: "hollow", level: 0.7, vibratoCents: 4, attack: 0.018, reverb: 0.35, echo: 0.12 }],
  },
  {
    name: "B, warm low reed lead with hats and chord stabs",
    firstBar: 40,
    line: themeB,
    voices: [{ timbre: "reed", level: 0.75, vibratoCents: 5, attack: 0.02, reverb: 0.3, echo: 0.1 }],
  },
  {
    name: "B, glass bell lead an octave higher with pad and arpeggio",
    firstBar: 58,
    line: themeB,
    voices: [
      { timbre: "glass", semitones: 12, level: 0.6, attack: 0.006, reverb: 0.4, echo: 0.22 },
      { timbre: "flute", semitones: 12, level: 0.25, attack: 0.02, reverb: 0.3 },
    ],
  },
  {
    name: "A, brass lead with parallel voices at the octave, twelfth, double octave and major seventeenth",
    firstBar: 76,
    line: themeA,
    voices: [
      { timbre: "brass", semitones: -12, level: 0.58, pan: -0.45, cents: -7, attack: 0.02, reverb: 0.3, echo: 0.12 },
      { timbre: "brass", semitones: -12, level: 0.58, pan: 0.45, cents: 7, phase: 0.37, attack: 0.02, reverb: 0.3 },
      { ...FLUTE_OVERTONE, semitones: 0, level: 0.3, pan: 0.2 },
      { ...FLUTE_OVERTONE, semitones: 7, level: 0.2, pan: -0.3 },
      { ...FLUTE_OVERTONE, semitones: 12, level: 0.14, pan: 0.3 },
      { ...FLUTE_OVERTONE, semitones: 16, level: 0.1, pan: -0.2 },
    ],
  },
  {
    name: "B, full saw lead in octaves with a parallel fifth",
    firstBar: 94,
    line: finaleLine,
    voices: [
      { timbre: "saw", level: 0.48, pan: -0.5, cents: -9, attack: 0.012, reverb: 0.3, echo: 0.14 },
      { timbre: "saw", level: 0.48, attack: 0.012, phase: 0.23, reverb: 0.3 },
      { timbre: "saw", level: 0.48, pan: 0.5, cents: 9, phase: 0.61, attack: 0.012, reverb: 0.3, echo: 0.14 },
      { timbre: "brass", semitones: -12, level: 0.5, attack: 0.015, reverb: 0.25 },
      { ...FLUTE_OVERTONE, semitones: 7, level: 0.16, pan: 0.25 },
    ],
  },
];
const FINALE_LOWER_VOICES = [
  { timbre: "saw", level: 0.36, pan: -0.3, cents: -6, attack: 0.012, reverb: 0.3 },
  { timbre: "saw", level: 0.36, pan: 0.3, cents: 6, phase: 0.43, attack: 0.012, reverb: 0.3 },
];
const CLOSING_RUN_VOICES = [
  { timbre: "saw", level: 0.5, pan: -0.4, cents: -8, attack: 0.006, reverb: 0.35 },
  { timbre: "saw", level: 0.5, pan: 0.4, cents: 8, phase: 0.41, attack: 0.006, reverb: 0.35 },
  { timbre: "brass", semitones: -12, level: 0.5, attack: 0.008, reverb: 0.3 },
];

const LINES = [
  ...PASSES,
  { firstBar: PASSES.at(-1).firstBar + 12, line: finaleLowerVoice, voices: FINALE_LOWER_VOICES },
  { firstBar: COLLAPSE_BAR, line: closingRun, voices: CLOSING_RUN_VOICES },
];
const renderedLeadNotes = [];

function playLine({ firstBar, line, voices }) {
  line.forEach((note, index) => {
    const repeated = line[index + 1]?.pitch === note.pitch;
    const first = sampleAt(firstBar, note.tick);
    voices.forEach(({ semitones = 0, ...voice }, voiceIndex) => {
      if (voiceIndex === 0) renderedLeadNotes.push({ first, pitch: note.pitch + semitones, semitones });
      playTone({
        release: 0.07,
        ...voice,
        pitch: note.pitch + semitones,
        first,
        samples: samplesIn(repeated ? note.ticks * 0.82 : note.ticks),
        vibratoCents: note.ticks >= TICKS_PER_QUARTER ? voice.vibratoCents : 0,
      });
    });
  });
}

function playChord({ bar, tick, ticks, names, timbre, level, release = 0.08, attack = 0.006, key = 0 }) {
  names.forEach((name, index) =>
    playTone({
      timbre,
      pitch: getMidiPitch(name) + key,
      first: sampleAt(bar, tick),
      samples: samplesIn(ticks),
      level,
      pan: ((index % 3) - 1) * 0.45,
      cents: ((index % 3) - 1) * 5,
      phase: index * 0.17,
      attack,
      release,
      reverb: 0.3,
    }),
  );
}

function playTuttiRitornello(firstBar) {
  for (const hit of snareHits) {
    const accented = hit.ticks === 12;
    playChord({
      bar: firstBar,
      tick: hit.tick,
      ticks: accented ? 8 : 3,
      names: ["C3", "G3", "C4", "E4", "G4", "C5", "E5"],
      timbre: "saw",
      level: accented ? 0.34 : 0.16,
    });
  }
}

function playCollapseAndFinalChord() {
  const collapse = sampleAt(COLLAPSE_BAR);
  playKick({ first: collapse, level: 1 });
  playCrash({ first: collapse, level: 0.52 });
  playChord({
    bar: COLLAPSE_BAR,
    tick: 0,
    ticks: 70,
    names: ["F2", "F3", "Ab3", "Bb3", "Db4", "F4"],
    timbre: "brass",
    level: 0.3,
    attack: 0.03,
  });
  playTone({
    timbre: "sub",
    pitch: getMidiPitch("F1"),
    first: collapse,
    samples: samplesIn(70),
    level: 0.6,
    attack: 0.01,
  });
  for (let tick = 0; tick < TICKS_PER_BAR; tick += 4)
    playSnare({
      first: sampleAt(COLLAPSE_BAR, tick),
      level: 0.95 + (1.25 * tick) / TICKS_PER_BAR,
      brightness: SNARE_BRIGHTNESS[TUTTI_STAGE],
    });
  const finalChord = sampleAt(FINAL_BAR);
  playKick({ first: finalChord, level: 1 });
  playCrash({ first: finalChord, level: 0.56 });
  playSnare({ first: finalChord, level: 1.9, brightness: SNARE_BRIGHTNESS[TUTTI_STAGE], reverb: 0.4 });
  playChord({
    bar: FINAL_BAR,
    tick: 0,
    ticks: 12,
    names: ["C3", "G3", "C4", "E4", "G4", "C5", "E5", "G5"],
    timbre: "saw",
    level: 0.3,
    release: 0.3,
  });
  playTone({
    timbre: "sub",
    pitch: getMidiPitch("C2"),
    first: finalChord,
    samples: samplesIn(14),
    level: 0.7,
    release: 0.3,
  });
}

function assertRenderedLeadMatchesTranscription() {
  const expected = LINES.flatMap(({ firstBar, line }) =>
    line.map((note) => [firstBar * TICKS_PER_BAR + note.tick, note.pitch]),
  );
  const rendered = renderedLeadNotes.map((note) => [
    Math.round((note.first - LEAD_IN_SAMPLES) / SAMPLES_PER_TICK),
    note.pitch - note.semitones,
  ]);
  assert.deepEqual(rendered, expected);
}

function addReverb() {
  const combDelays = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const allPassDelays = [556, 441, 341, 225];
  const feedback = 0.84;
  const damping = 0.3;
  const wetLevel = 0.028;
  const preDelay = seconds(0.02);
  [left, right].forEach((channel, channelIndex) => {
    const combs = combDelays.map((delay) => ({ buffer: new Float32Array(delay + channelIndex * 23), at: 0, low: 0 }));
    const allPasses = allPassDelays.map((delay) => ({ buffer: new Float32Array(delay + channelIndex * 23), at: 0 }));
    for (let index = preDelay; index < totalSamples; index++) {
      const input = reverbSend[index - preDelay];
      let wet = 0;
      for (const comb of combs) {
        const delayed = comb.buffer[comb.at];
        comb.low = delayed * (1 - damping) + comb.low * damping;
        comb.buffer[comb.at] = input + comb.low * feedback;
        comb.at = comb.at + 1 === comb.buffer.length ? 0 : comb.at + 1;
        wet += delayed;
      }
      for (const allPass of allPasses) {
        const delayed = allPass.buffer[allPass.at];
        allPass.buffer[allPass.at] = wet + delayed * 0.5;
        allPass.at = allPass.at + 1 === allPass.buffer.length ? 0 : allPass.at + 1;
        wet = delayed - wet;
      }
      channel[index] += wet * wetLevel;
    }
  });
}

function addEcho() {
  const eighth = samplesIn(12);
  const quarter = samplesIn(24);
  const feedback = 0.32;
  const smoothing = 0.75;
  const line = new Float32Array(totalSamples);
  let low = 0;
  for (let index = 0; index < totalSamples; index++) {
    const repeated = index >= quarter ? line[index - quarter] : 0;
    low = repeated * (1 - smoothing) + low * smoothing;
    line[index] = echoSend[index] + low * feedback;
    if (index >= eighth) left[index] += line[index - eighth] * 0.5;
    if (index >= quarter) right[index] += line[index - quarter] * 0.5;
  }
}

const BUILD = [
  { name: "opening ritornellos", firstBar: 0, endBar: 4, decibels: -12 },
  { name: "pass 1", firstBar: 4, endBar: 20, decibels: -9.5 },
  { name: "pass 2", firstBar: 20, endBar: 38, decibels: -8 },
  { name: "pass 3", firstBar: 38, endBar: 56, decibels: -6.5 },
  { name: "pass 4", firstBar: 56, endBar: 74, decibels: -5 },
  { name: "pass 5", firstBar: 74, endBar: 92, decibels: -3.5 },
  { name: "pass 6", firstBar: 92, endBar: 110, decibels: -2.2 },
  { name: "E major", firstBar: 110, endBar: 118, decibels: -1 },
  { name: "return to C and cadence", firstBar: 118, endBar: FINAL_BAR, decibels: 0 },
];

for (let bar = 0; bar < STAGE_FIRST_BARS[TUTTI_STAGE]; bar += 2) playRitornello(bar);
for (const bar of [118, 120]) {
  playRitornello(bar);
  playTuttiRitornello(bar);
}
for (const line of LINES) playLine(line);
playCollapseAndFinalChord();
assertRenderedLeadMatchesTranscription();
addReverb();
addEcho();
const { render, limiting } = masterTrack({
  left,
  right,
  climaxCrestDecibels: 11.5,
  sections: BUILD.map(({ firstBar, endBar, ...section }) => ({
    ...section,
    first: sampleAt(firstBar),
    end: sampleAt(endBar),
  })),
});
const encoded = await publishTrack({
  left,
  right,
  track: {
    id: "bolero",
    file: "bolero.mp3",
    title: "Boléro (Aegis remix)",
    artist: "Maurice Ravel",
    sourceUrl: "https://imslp.org/wiki/Bol%C3%A9ro_(Ravel,_Maurice)",
    license: "Public domain",
    licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    generator: "tools/diagnostics/render-bolero-remix.mjs",
    modifications: "Arranged and synthesized in code from the public-domain score; no recording or sample used",
  },
});
console.log(
  JSON.stringify(
    {
      timeline: [
        { seconds: 0, section: "Snare, plucked bass and fifths" },
        ...PASSES.map((pass) => ({ seconds: sampleAt(pass.firstBar) / SAMPLE_RATE, section: pass.name })),
        { seconds: sampleAt(106) / SAMPLE_RATE, section: "Bridge into the modulation" },
        { seconds: sampleAt(110) / SAMPLE_RATE, section: "E major, lead in thirds and fourths" },
        { seconds: sampleAt(118) / SAMPLE_RATE, section: "Return to C, full ritornellos" },
        { seconds: sampleAt(COLLAPSE_BAR) / SAMPLE_RATE, section: "Closing run over F" },
        { seconds: sampleAt(FINAL_BAR) / SAMPLE_RATE, section: "Final C chord and decay" },
      ],
      limiting,
      render,
      encoded,
    },
    null,
    2,
  ),
);
