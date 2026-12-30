import assert from "node:assert/strict";
import { boleroTranscription } from "./bolero/boleroTranscription.mjs";
import { getMidiPitch } from "./bolero/getMidiPitch.mjs";
import { loadOrchestraSamples } from "./bolero/loadOrchestraSamples.mjs";
import { masterTrack } from "./bolero/masterTrack.mjs";
import { publishTrack } from "./bolero/publishTrack.mjs";

const SAMPLE_RATE = 44100;
const QUARTERS_PER_MINUTE = 76;
const TOTAL_BARS = 106;
const TAIL_SECONDS = 1.4;
const { ticksPerQuarter, ticksPerBar, themeA, themeB, finaleLine, finaleLowerVoice, closingRun, snareHits, ostinato } =
  boleroTranscription;
const SAMPLES_PER_TICK = (60 / QUARTERS_PER_MINUTE / ticksPerQuarter) * SAMPLE_RATE;
const LEAD_IN_SAMPLES = Math.round(0.06 * SAMPLE_RATE);

const seconds = (value) => Math.round(value * SAMPLE_RATE);
const sampleAt = (bar, tick = 0) => LEAD_IN_SAMPLES + Math.round((bar * ticksPerBar + tick) * SAMPLES_PER_TICK);
const samplesIn = (ticks) => Math.round(ticks * SAMPLES_PER_TICK);
const decibels = (ratio) => 20 * Math.log10(ratio);

const totalSamples = sampleAt(TOTAL_BARS) + seconds(TAIL_SECONDS);
const left = new Float32Array(totalSamples);
const right = new Float32Array(totalSamples);
const leftHall = new Float32Array(totalSamples);
const rightHall = new Float32Array(totalSamples);
const leadStem = new Float32Array(totalSamples);
const instruments = await loadOrchestraSamples();

const SEATS = {
  flute: { pan: -0.15, hall: 0.8 },
  oboe: { pan: 0.12, hall: 0.8 },
  clarinet: { pan: -0.2, hall: 0.8 },
  bassoon: { pan: 0.2, hall: 0.8 },
  horn: { pan: -0.5, hall: 1 },
  hornStaccato: { pan: -0.5, hall: 1 },
  trumpet: { pan: 0.35, hall: 0.9 },
  trumpetStaccato: { pan: 0.35, hall: 0.9 },
  trombone: { pan: 0.5, hall: 0.9 },
  tromboneStaccato: { pan: 0.5, hall: 0.9 },
  tubaStaccato: { pan: 0.45, hall: 0.8 },
  violins: { pan: -0.4, hall: 0.7 },
  violinsPizzicato: { pan: -0.4, hall: 0.6 },
  violas: { pan: 0.25, hall: 0.7 },
  violasPizzicato: { pan: 0.25, hall: 0.6 },
  cellosPizzicato: { pan: 0.4, hall: 0.6 },
  bassPizzicato: { pan: 0.45, hall: 0.4 },
  harp: { pan: -0.6, hall: 0.7 },
  timpani: { pan: 0.1, hall: 0.8 },
  snareSoft: { pan: 0, hall: 0.6 },
  snare: { pan: 0, hall: 0.6 },
  snareLoud: { pan: 0, hall: 0.6 },
  bassDrum: { pan: -0.1, hall: 0.7 },
  cymbals: { pan: 0.05, hall: 0.6 },
  gong: { pan: -0.3, hall: 0.7 },
};

function createNoise(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2147483648 - 1;
  };
}
const noise = createNoise(0x72617665);

function interpolate(channel, position) {
  const index = Math.floor(position);
  const fraction = position - index;
  const before = channel[index - 1] ?? 0;
  const from = channel[index] ?? 0;
  const to = channel[index + 1] ?? 0;
  const after = channel[index + 2] ?? 0;
  const slope = (to - before) / 2;
  const curve = before - 2.5 * from + 2 * to - after / 2;
  const bend = (after - before) / 2 + 1.5 * (from - to);
  return ((bend * fraction + curve) * fraction + slope) * fraction + from;
}

const turns = new Map();

function chooseSample({ instrument, pitch }) {
  const { samples } = instruments.get(instrument);
  const distance = (sample) => (pitch === undefined ? 0 : Math.abs(sample.pitch - pitch));
  const nearest = Math.min(...samples.map(distance));
  const matches = samples.filter((sample) => distance(sample) === nearest);
  const turn = turns.get(instrument) ?? 0;
  turns.set(instrument, turn + 1);
  return matches[turn % matches.length];
}

const energies = new Map();

function playSample({ instrument, pitch, first, samples, level, attack, release, isLead = false }) {
  const sample = chooseSample({ instrument, pitch });
  const shift = pitch === undefined ? 0 : pitch - sample.pitch;
  assert(Math.abs(shift) <= 7, `${instrument} has no sample near pitch ${pitch}`);
  const rate = 2 ** (shift / 12);
  const { pan, hall } = SEATS[instrument];
  const { isSustained } = instruments.get(instrument);
  const attackSamples = seconds(attack ?? (isSustained ? 0.035 : 0.001));
  const releaseSamples = seconds(release ?? (isSustained ? 0.09 : 0.06));
  const start = Math.max(0, first - (isSustained ? Math.round(attackSamples / 3) : 0));
  const available = Math.floor((sample.channels[0].length - sample.first - 3) / rate);
  const length = Math.min(samples + releaseSamples, available, totalSamples - start);
  const gain = level / sample.level;
  const sides = [Math.cos(((pan + 1) * Math.PI) / 4), Math.sin(((pan + 1) * Math.PI) / 4)];
  let energy = 0;
  for (let index = 0; index < length; index++) {
    let envelope = gain;
    if (index < attackSamples) {
      envelope *= 0.5 - 0.5 * Math.cos((Math.PI * index) / attackSamples);
    }
    if (index >= length - releaseSamples) {
      envelope *= 0.5 - 0.5 * Math.cos((Math.PI * (length - index)) / releaseSamples);
    }
    const position = sample.first + index * rate;
    const leftValue = interpolate(sample.channels[0], position) * envelope * sides[0];
    const rightValue = interpolate(sample.channels[1], position) * envelope * sides[1];
    const at = start + index;
    left[at] += leftValue;
    right[at] += rightValue;
    leftHall[at] += leftValue * hall;
    rightHall[at] += rightValue * hall;
    if (isLead) {
      leadStem[at] += leftValue + rightValue;
    }
    energy += leftValue ** 2 + rightValue ** 2;
  }
  const bar = Math.floor((first - LEAD_IN_SAMPLES) / samplesIn(ticksPerBar));
  const heard = energies.get(instrument) ?? new Float64Array(TOTAL_BARS + 1);
  heard[Math.max(0, bar)] += energy;
  energies.set(instrument, heard);
}

const STAGES = [
  { name: "Snare drum and plucked strings", firstBar: 0, decibels: -13.8 },
  { name: "Theme A, flute", firstBar: 4, decibels: -8.8 },
  { name: "Theme A, clarinet, with double bass and horn rhythm", firstBar: 20, decibels: -7.9 },
  { name: "Theme B, bassoon then horn, with harp and trumpet rhythm", firstBar: 38, decibels: -6.4 },
  { name: "Theme A in parallel voices, then violins, with timpani", firstBar: 56, decibels: -4.5 },
  { name: "Theme B, full orchestra", firstBar: 74, decibels: -2.5 },
  { name: "E major", firstBar: 92, decibels: -1.4 },
  { name: "Return to C and cadence", firstBar: 100, decibels: 0 },
];
const [, , CLARINET, BASSOON, PARALLEL, FULL, E_MAJOR] = STAGES.map((_, index) => index);
const COLLAPSE_BAR = 104;
const FINAL_BAR = 105;
const SNARES = ["snareSoft", "snareSoft", "snareSoft", "snare", "snare", "snareLoud", "snareLoud", "snareLoud"];
const SNARE_LEVELS = [0.6, 0.6, 0.65, 0.75, 0.9, 1.15, 1.3, 1.5];

function playStruck({ bar, tick = 0, ticks = 24, names, instrument, level, key = 0, release }) {
  for (const name of names) {
    playSample({
      instrument,
      pitch: getMidiPitch(name) + key,
      first: sampleAt(bar, tick) + Math.round(noise() * 0.003 * SAMPLE_RATE),
      samples: samplesIn(ticks),
      level: level * (1 + 0.06 * noise()),
      release,
    });
  }
}

function playSustained({ bar, tick = 0, ticks, names, instrument, level, key = 0, attack = 0.12, release = 0.25 }) {
  for (const name of names) {
    playSample({
      instrument,
      pitch: getMidiPitch(name) + key,
      first: sampleAt(bar, tick),
      samples: samplesIn(ticks),
      level,
      attack,
      release,
    });
  }
}

function playSnare({ bar, tick, instrument, level }) {
  playSample({
    instrument,
    first: sampleAt(bar, tick) + Math.round(noise() * 0.002 * SAMPLE_RATE),
    samples: seconds(0.35),
    level: level * (1 + 0.05 * noise()),
    release: 0.15,
  });
}

function playRhythm({ bar, instrument, names, level, key }) {
  for (const hit of snareHits) {
    const isAccented = hit.ticks === 12;
    playStruck({
      bar,
      tick: hit.tick,
      ticks: isAccented ? 7 : 3,
      names,
      instrument,
      level: level * (isAccented ? 1 : 0.7),
      key,
      release: 0.05,
    });
  }
}

function playOstinato({ bar, stage, key }) {
  const pluckLevel = [0.85, 0.85, 0.8, 0.8, 0.85, 0.95, 0.95, 1][stage];
  for (const beat of ostinato) {
    const isOffBeat = beat.tick % ticksPerBar >= ticksPerQuarter;
    for (const name of beat.pitches) {
      const instrument = getMidiPitch(name) < 55 ? "cellosPizzicato" : "violasPizzicato";
      playStruck({ bar, tick: beat.tick, ticks: beat.ticks, names: [name], instrument, level: pluckLevel, key });
    }
    if (stage >= BASSOON) {
      const names = beat.pan < 0 ? ["G4"] : ["G3"];
      playStruck({ bar, tick: beat.tick, ticks: 40, names, instrument: "harp", level: 0.3, key, release: 0.2 });
    }
    if (stage >= PARALLEL && isOffBeat) {
      const names = beat.pan < 0 ? ["E4", "C5", "E5"] : ["C4", "E4", "G4"];
      playStruck({ bar, tick: beat.tick, ticks: beat.ticks, names, instrument: "violinsPizzicato", level: 0.32, key });
    }
    if (stage >= FULL) {
      const names = isOffBeat ? ["G3"] : ["C3"];
      playStruck({ bar, tick: beat.tick, ticks: 9, names, instrument: "tromboneStaccato", level: 0.55, key });
    }
  }
}

function playBass({ bar, stage, key }) {
  const line = [
    { tick: 0, name: "C2", timpani: "C3" },
    { tick: 48, name: "G1", timpani: "G2" },
    { tick: 72, name: "C2", timpani: "C3" },
    { tick: 120, name: "G1", timpani: "G2" },
    { tick: 132, name: "G1", timpani: "G2" },
  ];
  for (const { tick, name, timpani } of line) {
    playStruck({
      bar,
      tick,
      ticks: 22,
      names: [name],
      instrument: "bassPizzicato",
      level: stage >= FULL ? 1.2 : 0.8,
      key,
      release: 0.12,
    });
    if (stage >= PARALLEL) {
      const level = stage >= FULL ? 0.95 : 0.5;
      playStruck({ bar, tick, ticks: 30, names: [timpani], instrument: "timpani", level, key, release: 0.3 });
    }
    if (stage >= FULL) {
      playStruck({ bar, tick, ticks: 10, names: [name], instrument: "tubaStaccato", level: 0.95, key });
    }
  }
}

function playRitornello(bar) {
  const stage = STAGES.findLastIndex(({ firstBar }) => bar >= firstBar);
  const key = stage === E_MAJOR ? 4 : 0;
  for (const hit of snareHits) {
    const accent = hit.ticks === 12 ? 1 : 0.5 + 0.2 * ((hit.tick % 12) / 8);
    playSnare({ bar, tick: hit.tick, instrument: SNARES[stage], level: SNARE_LEVELS[stage] * accent });
  }
  playOstinato({ bar, stage, key });
  if (stage >= CLARINET) {
    playBass({ bar, stage, key });
    playRhythm({ bar, instrument: "hornStaccato", names: ["G3"], level: stage >= FULL ? 0.34 : 0.2, key });
  }
  if (stage >= BASSOON) {
    playRhythm({ bar, instrument: "trumpetStaccato", names: ["G4"], level: stage >= FULL ? 0.3 : 0.16, key });
  }
  if (stage >= FULL) {
    playRhythm({ bar, instrument: "hornStaccato", names: ["C4", "E4"], level: 0.26, key });
    playSustained({
      bar,
      ticks: 2 * ticksPerBar - 6,
      names: ["C3", "G3", "E4"],
      instrument: "violas",
      level: 0.2,
      key,
    });
    for (const drumBar of [bar, bar + 1]) {
      playSample({
        instrument: "bassDrum",
        first: sampleAt(drumBar),
        samples: seconds(1.2),
        level: 0.95,
        release: 0.6,
      });
    }
  }
}

const PASSES = [
  { name: "Theme A, flute", firstBar: 4, line: themeA, voices: [{ instrument: "flute", level: 1 }] },
  { name: "Theme A, clarinet", firstBar: 22, line: themeA, voices: [{ instrument: "clarinet", level: 1 }] },
  {
    name: "Theme B, bassoon, joined by horn",
    firstBar: 40,
    line: themeB,
    voices: [
      { instrument: "bassoon", level: 1 },
      { instrument: "horn", level: 0.6, fromBar: 11 },
    ],
  },
  {
    name: "Theme A, horn with flutes in parallel, joined by oboe and violins",
    firstBar: 58,
    line: themeA,
    voices: [
      { instrument: "horn", semitones: -12, level: 0.95 },
      { instrument: "clarinet", level: 0.5 },
      { instrument: "flute", semitones: 7, level: 0.3 },
      { instrument: "flute", semitones: 12, level: 0.36 },
      { instrument: "flute", semitones: 16, level: 0.2 },
      { instrument: "oboe", level: 0.55, fromBar: 8 },
      { instrument: "violins", level: 0.75, fromBar: 8 },
      { instrument: "violins", semitones: 12, level: 0.45, fromBar: 8 },
    ],
  },
  {
    name: "Theme B, violins in octaves with violas, joined by trumpet",
    firstBar: 76,
    line: finaleLine,
    voices: [
      { instrument: "violins", level: 1.05 },
      { instrument: "violas", semitones: -12, level: 0.7 },
      { instrument: "flute", level: 0.4 },
      { instrument: "oboe", level: 0.45 },
      { instrument: "bassoon", semitones: -12, level: 0.35 },
      { instrument: "trumpet", semitones: -12, level: 0.8, fromBar: 6 },
    ],
  },
];
const LINES = [
  ...PASSES,
  {
    firstBar: 88,
    line: finaleLowerVoice,
    voices: [
      { instrument: "violins", level: 0.6 },
      { instrument: "clarinet", level: 0.5 },
      { instrument: "trumpet", semitones: -12, level: 0.55 },
    ],
  },
  {
    firstBar: COLLAPSE_BAR,
    line: closingRun,
    voices: [
      { instrument: "violins", level: 1.1 },
      { instrument: "flute", level: 0.5 },
      { instrument: "trumpet", semitones: -12, level: 0.8 },
    ],
  },
];
const playedLeadNotes = [];

function playLine({ firstBar, line, voices }) {
  const isMelody = PASSES.some((pass) => pass.firstBar === firstBar);
  line.forEach((note, index) => {
    const isRepeated = line[index + 1]?.pitch === note.pitch;
    const first = sampleAt(firstBar, note.tick);
    voices.forEach(({ instrument, semitones = 0, level, fromBar = 0 }, voiceIndex) => {
      if (note.tick < fromBar * ticksPerBar) {
        return;
      }
      const isLead = voiceIndex === 0;
      if (isLead) {
        playedLeadNotes.push({
          first,
          samples: samplesIn(note.ticks),
          pitch: note.pitch + semitones,
          semitones,
          isMelody,
        });
      }
      playSample({
        instrument,
        pitch: note.pitch + semitones,
        first,
        samples: samplesIn(isRepeated ? note.ticks * 0.82 : note.ticks),
        level,
        release: isRepeated ? 0.04 : 0.09,
        isLead: isLead && isMelody,
      });
    });
  });
}

function playTuttiRhythm(bar) {
  playRhythm({ bar, instrument: "trumpetStaccato", names: ["C5", "E5"], level: 0.42 });
  playRhythm({ bar, instrument: "tromboneStaccato", names: ["C3", "G3"], level: 0.36 });
  playSustained({
    bar,
    ticks: 2 * ticksPerBar - 4,
    names: ["G4", "C5", "E5", "C6"],
    instrument: "violins",
    level: 0.42,
  });
  playSustained({ bar, ticks: 2 * ticksPerBar - 4, names: ["C4", "E4", "G4"], instrument: "trumpet", level: 0.3 });
}

function playCrash({ bar, level, hasGong = false }) {
  playSample({ instrument: "cymbals", first: sampleAt(bar), samples: seconds(2.4), level, release: 1.2 });
  if (hasGong) {
    playSample({ instrument: "gong", first: sampleAt(bar), samples: seconds(2.6), level: level * 0.8, release: 1.2 });
  }
}

function playCadence() {
  const chords = [
    { instrument: "trombone", names: ["F2", "F3", "Ab3"], level: 0.55 },
    { instrument: "horn", names: ["Bb3", "Db4"], level: 0.55 },
    { instrument: "trumpet", names: ["F4", "Ab4"], level: 0.4 },
  ];
  for (const chord of chords) {
    playSustained({ ...chord, bar: COLLAPSE_BAR, ticks: 66, attack: 0.04, release: 0.1 });
  }
  playCrash({ bar: COLLAPSE_BAR, level: 0.6 });
  playSample({ instrument: "bassDrum", first: sampleAt(COLLAPSE_BAR), samples: seconds(1.2), level: 1.2 });
  for (let tick = 0; tick < ticksPerBar; tick += 4) {
    const level = 0.9 + (0.9 * tick) / ticksPerBar;
    playSnare({ bar: COLLAPSE_BAR, tick, instrument: "snareLoud", level });
  }
  const finalChord = [
    { instrument: "trombone", names: ["C3", "G3"], level: 0.7 },
    { instrument: "horn", names: ["C4", "E4"], level: 0.6 },
    { instrument: "trumpet", names: ["G4", "C5", "E5"], level: 0.55 },
    { instrument: "violins", names: ["C5", "E5", "C6"], level: 0.6 },
    { instrument: "violas", names: ["C3", "G3", "E4"], level: 0.5 },
  ];
  for (const chord of finalChord) {
    playSustained({ ...chord, bar: FINAL_BAR, ticks: 14, attack: 0.012, release: 0.22 });
  }
  playStruck({ bar: FINAL_BAR, names: ["C2"], instrument: "tubaStaccato", level: 0.8 });
  playStruck({ bar: FINAL_BAR, ticks: 40, names: ["C3"], instrument: "timpani", level: 0.9, release: 0.6 });
  playSnare({ bar: FINAL_BAR, tick: 0, instrument: "snareLoud", level: 1.8 });
  playSample({ instrument: "bassDrum", first: sampleAt(FINAL_BAR), samples: seconds(1.6), level: 1.4, release: 0.9 });
  playCrash({ bar: FINAL_BAR, level: 0.75, hasGong: true });
}

function assertPlayedLeadMatchesTranscription() {
  const expected = LINES.flatMap(({ firstBar, line }) =>
    line.map((note) => [firstBar * ticksPerBar + note.tick, note.pitch]),
  );
  const played = playedLeadNotes.map((note) => [
    Math.round((note.first - LEAD_IN_SAMPLES) / SAMPLES_PER_TICK),
    note.pitch - note.semitones,
  ]);
  assert.deepEqual(played, expected);
}

const PITCH_WINDOW = 2048;

function measurePitch({ signal, center, expected }) {
  const period = SAMPLE_RATE / (440 * 2 ** ((expected - 69) / 12));
  const shortest = Math.floor(period / 1.45);
  const longest = Math.ceil(period * 1.45);
  const first = center - Math.round((PITCH_WINDOW + longest) / 2);
  const differences = new Float64Array(longest + 2);
  for (let lag = shortest - 1; lag <= longest + 1; lag++) {
    for (let index = 0; index < PITCH_WINDOW; index++) {
      differences[lag] += (signal[first + index] - signal[first + index + lag]) ** 2;
    }
  }
  let best = shortest;
  for (let lag = shortest; lag <= longest; lag++) {
    if (differences[lag] < differences[best]) {
      best = lag;
    }
  }
  const [before, at, after] = [differences[best - 1], differences[best], differences[best + 1]];
  const lag = best + (before - after) / (2 * (before - 2 * at + after) || 1);
  return 69 + 12 * Math.log2(SAMPLE_RATE / lag / 440);
}

function assertLeadIsInTune() {
  const measured = playedLeadNotes
    .filter(({ samples, isMelody }) => isMelody && samples >= samplesIn(6))
    .map(({ first, samples, pitch }) => ({
      bar: Math.floor((first - LEAD_IN_SAMPLES) / samplesIn(ticksPerBar)),
      pitch,
      cents:
        100 * (measurePitch({ signal: leadStem, center: first + Math.round(samples * 0.55), expected: pitch }) - pitch),
    }));
  const wrong = measured.filter(({ cents }) => Math.abs(cents) > 45);
  const mean = measured.reduce((sum, { cents }) => sum + Math.abs(cents), 0) / measured.length;
  assert.deepEqual(wrong, [], "Lead out of tune with the transcription");
  return {
    notes: measured.length,
    meanCents: mean,
    widestCents: Math.max(...measured.map(({ cents }) => Math.abs(cents))),
  };
}

function getToneLevel({ hertz, first, samples }) {
  const step = (2 * Math.PI * hertz) / SAMPLE_RATE;
  let real = 0;
  let imaginary = 0;
  for (let index = 0; index < samples; index++) {
    const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * index) / samples);
    const value = (left[first + index] + right[first + index]) * window;
    real += value * Math.cos(step * index);
    imaginary += value * Math.sin(step * index);
  }
  return Math.hypot(real, imaginary);
}

function assertSolosAreHeardInTheMix() {
  const solos = playedLeadNotes.filter(({ first, samples }) => first < sampleAt(58) && samples >= samplesIn(12));
  const heard = solos.filter(({ first, samples, pitch }) => {
    const getStrength = (offset) =>
      [1, 2, 3].reduce((sum, harmonic) => {
        const hertz = harmonic * 440 * 2 ** ((pitch + offset - 69) / 12);
        return sum + getToneLevel({ hertz, first: first + seconds(0.08), samples: samples - seconds(0.08) });
      }, 0);
    const strength = getStrength(0);
    return strength > getStrength(-1) && strength > getStrength(1);
  });
  assert(heard.length / solos.length > 0.95, `Only ${heard.length} of ${solos.length} solo notes stand out`);
  return { notes: solos.length, heard: heard.length };
}

function createDelay(length) {
  const buffer = new Float32Array(length);
  let at = 0;
  return {
    read: () => buffer[at],
    write: (value) => {
      buffer[at] = value;
      at = at + 1 === length ? 0 : at + 1;
    },
  };
}

function createDiffuser(lengths) {
  const stages = lengths.map(createDelay);
  return (input) =>
    stages.reduce((value, stage) => {
      const delayed = stage.read();
      const stored = value + delayed * 0.6;
      stage.write(stored);
      return delayed - stored * 0.6;
    }, input);
}

function addHall() {
  const decaySeconds = 1.9;
  const damping = 0.32;
  const wetShare = 0.42;
  const lengths = [1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797];
  const lines = lengths.map(createDelay);
  const gains = lengths.map((length) => 10 ** ((-3 * length) / (decaySeconds * SAMPLE_RATE)));
  const lows = lengths.map(() => 0);
  const diffusers = [createDiffuser([142, 379, 107, 277]), createDiffuser([151, 353, 113, 293])];
  const lowCut = Math.exp((-2 * Math.PI * 160) / SAMPLE_RATE);
  const removed = [0, 0];
  const preDelay = seconds(0.022);
  const wet = [new Float32Array(totalSamples), new Float32Array(totalSamples)];
  let sentEnergy = 0;
  let wetEnergy = 0;
  for (let index = preDelay; index < totalSamples; index++) {
    const inputs = [leftHall, rightHall].map((send, side) => {
      const value = send[index - preDelay];
      removed[side] = value * (1 - lowCut) + removed[side] * lowCut;
      sentEnergy += value ** 2;
      return diffusers[side](value - removed[side]);
    });
    const outputs = lines.map((line, number) => {
      lows[number] = line.read() * (1 - damping) + lows[number] * damping;
      return lows[number] * gains[number];
    });
    const shared = outputs.reduce((sum, value) => sum + value, 0) / 4;
    lines.forEach((line, number) => line.write(outputs[number] - shared + inputs[number % 2]));
    for (const side of [0, 1]) {
      const value =
        outputs[side] - outputs[2 + side] + outputs[4 + side] - outputs[6 + side] + 0.4 * outputs[(side + 3) % 8];
      wet[side][index] = value;
      wetEnergy += value ** 2;
    }
  }
  const gain = wetShare * Math.sqrt(sentEnergy / wetEnergy);
  for (let index = 0; index < totalSamples; index++) {
    left[index] += wet[0][index] * gain;
    right[index] += wet[1][index] * gain;
  }
}

const sections = STAGES.map(({ name, firstBar, decibels: level }, index) => ({
  name,
  decibels: level,
  first: sampleAt(firstBar),
  end: sampleAt(STAGES[index + 1]?.firstBar ?? FINAL_BAR),
}));

function describeBalance() {
  return STAGES.map(({ name, firstBar }, index) => {
    const endBar = STAGES[index + 1]?.firstBar ?? COLLAPSE_BAR;
    const samples = sampleAt(endBar) - sampleAt(firstBar);
    const levels = [...energies].map(([instrument, heard]) => [
      instrument,
      decibels(Math.sqrt(heard.slice(firstBar, endBar).reduce((sum, value) => sum + value, 0) / samples)),
    ]);
    return {
      name,
      ...Object.fromEntries(
        levels.filter(([, level]) => level > -60).map(([instrument, level]) => [instrument, Number(level.toFixed(1))]),
      ),
    };
  });
}

for (let bar = 0; bar < COLLAPSE_BAR; bar += 2) {
  playRitornello(bar);
}
for (const bar of [100, 102]) {
  playTuttiRhythm(bar);
}
for (const line of LINES) {
  playLine(line);
}
for (const bar of [76, 92, 100]) {
  playCrash({ bar, level: bar === 76 ? 0.35 : 0.5, hasGong: bar === 100 });
}
playCadence();
assertPlayedLeadMatchesTranscription();
const tuning = assertLeadIsInTune();
addHall();
const { render, limiting, gains } = masterTrack({ left, right, sections, climaxCrestDecibels: 11.5 });
const solos = assertSolosAreHeardInTheMix();
const encoded = await publishTrack({
  left,
  right,
  track: {
    id: "boleroOrchestra",
    file: "bolero-orchestra.mp3",
    title: "Boléro (Aegis orchestra)",
    artist: "Maurice Ravel",
    sourceUrl: "https://imslp.org/wiki/Bol%C3%A9ro_(Ravel,_Maurice)",
    license: "Public domain",
    licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    samples: {
      title: "VSCO 2: Community Edition",
      artist: "Versilian Studios",
      sourceUrl: "https://versilian-studios.com/vsco-community/",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    generator: "tools/diagnostics/render-bolero-orchestra.mjs",
    modifications: "Arranged in code from the public-domain score and played with CC0 samples; no recording used",
  },
});
console.log(
  JSON.stringify(
    {
      timeline: sections.map(({ name, first }) => ({ seconds: first / SAMPLE_RATE, name })),
      balance: describeBalance(),
      gains,
      tuning,
      solos,
      limiting,
      render,
      encoded,
    },
    null,
    2,
  ),
);
