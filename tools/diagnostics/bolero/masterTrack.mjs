import assert from "node:assert/strict";

const SAMPLE_RATE = 44100;
const PEAK_CEILING = 10 ** (-24.5 / 20);

const decibels = (ratio) => 20 * Math.log10(ratio);
const seconds = (value) => Math.round(value * SAMPLE_RATE);

function removeDirectCurrent(channels) {
  const pole = Math.exp((-2 * Math.PI * 22) / SAMPLE_RATE);
  for (const channel of channels) {
    let previousInput = 0;
    let previousOutput = 0;
    for (let index = 0; index < channel.length; index++) {
      const input = channel[index];
      previousOutput = input - previousInput + pole * previousOutput;
      previousInput = input;
      channel[index] = previousOutput;
    }
  }
}

function getRootMeanSquare({ left, right, first, end }) {
  let square = 0;
  for (let index = first; index < end; index++) {
    square += left[index] ** 2 + right[index] ** 2;
  }
  return Math.sqrt(square / (2 * (end - first)));
}

function shapeBuild({ left, right, sections, climaxCrestDecibels }) {
  const climaxLevel = PEAK_CEILING / 10 ** (climaxCrestDecibels / 20);
  const anchors = sections.map(({ first, end, decibels: level }) => ({
    sample: (first + end) / 2,
    gain: decibels(climaxLevel / getRootMeanSquare({ left, right, first, end })) + level,
  }));
  let next = 1;
  for (let index = 0; index < left.length; index++) {
    while (next < anchors.length - 1 && index > anchors[next].sample) {
      next++;
    }
    const from = anchors[next - 1];
    const to = anchors[next];
    const progress = Math.min(1, Math.max(0, (index - from.sample) / (to.sample - from.sample)));
    const gain = 10 ** ((from.gain + (to.gain - from.gain) * progress) / 20);
    left[index] *= gain;
    right[index] *= gain;
  }
  return anchors;
}

function limitPeaks({ left, right }) {
  const totalSamples = left.length;
  const lookAhead = seconds(0.004);
  const recoverPerSample = 1 - Math.exp(-1 / seconds(0.09));
  const required = new Float32Array(totalSamples);
  for (let index = 0; index < totalSamples; index++) {
    required[index] = Math.min(1, PEAK_CEILING / Math.max(Math.abs(left[index]), Math.abs(right[index]), 1e-9));
  }
  const held = new Float32Array(totalSamples);
  const candidates = new Int32Array(totalSamples);
  let head = 0;
  let tail = 0;
  let ahead = 0;
  let recovering = 1;
  for (let index = 0; index < totalSamples; index++) {
    for (; ahead < Math.min(totalSamples, index + lookAhead + 1); ahead++) {
      while (tail > head && required[candidates[tail - 1]] >= required[ahead]) {
        tail--;
      }
      candidates[tail++] = ahead;
    }
    while (candidates[head] < index) {
      head++;
    }
    recovering = Math.min(required[candidates[head]], recovering + (1 - recovering) * recoverPerSample);
    held[index] = recovering;
  }
  let sum = 0;
  let reduced = 0;
  let deepest = 1;
  for (let index = 0; index < totalSamples; index++) {
    sum += held[index] - (index >= lookAhead ? held[index - lookAhead] : 1);
    const gain = Math.min(held[index], sum / lookAhead + 1);
    if (gain < 0.999) {
      reduced++;
    }
    deepest = Math.min(deepest, gain);
    left[index] *= gain;
    right[index] *= gain;
  }
  return { reducedShare: reduced / totalSamples, deepestDecibels: decibels(deepest) };
}

function fadeEnds(channels) {
  const opening = seconds(0.05);
  const closing = seconds(0.15);
  for (const channel of channels) {
    for (let index = 0; index < opening; index++) {
      channel[index] *= index / opening;
    }
    for (let index = 0; index < closing; index++) {
      channel[channel.length - 1 - index] *= index / closing;
    }
  }
}

function measureRender({ left, right, sections }) {
  const totalSamples = left.length;
  const getLevel = ({ first, end }) => decibels(getRootMeanSquare({ left, right, first, end }));
  let peak = 0;
  let sum = 0;
  let largestStep = 0;
  for (const channel of [left, right]) {
    for (let index = 0; index < totalSamples; index++) {
      peak = Math.max(peak, Math.abs(channel[index]));
      sum += channel[index];
      if (index) {
        largestStep = Math.max(largestStep, Math.abs(channel[index] - channel[index - 1]));
      }
    }
  }
  return {
    seconds: totalSamples / SAMPLE_RATE,
    peakDbFS: decibels(peak),
    rmsDbFS: getLevel({ first: 0, end: totalSamples }),
    openingRmsDbFS: getLevel(sections[0]),
    climaxRmsDbFS: getLevel(sections.at(-1)),
    closingRmsDbFS: getLevel({ first: totalSamples - seconds(0.5), end: totalSamples }),
    directCurrent: sum / (2 * totalSamples),
    largestStep,
    loopStep: Math.max(Math.abs(left.at(-1) - left[0]), Math.abs(right.at(-1) - right[0])),
    build: sections.map((section) => ({ section: section.name, rmsDbFS: getLevel(section) })),
  };
}

export function masterTrack({ left, right, sections, climaxCrestDecibels }) {
  const channels = [left, right];
  removeDirectCurrent(channels);
  const anchors = shapeBuild({ left, right, sections, climaxCrestDecibels });
  const limiting = limitPeaks({ left, right });
  fadeEnds(channels);
  const render = measureRender({ left, right, sections });
  assert(render.seconds > 180 && render.seconds < 270, "Length must stay between 3:00 and 4:30");
  assert(render.peakDbFS <= -24.4, "Peak above the music bus ceiling");
  assert(render.openingRmsDbFS >= -50, "Opening too quiet for a game");
  assert(Math.abs(render.directCurrent) < 1e-5, "Direct current offset");
  assert(render.largestStep < 10 ** (render.peakDbFS / 20), "Click-sized sample step");
  assert(render.loopStep < 1e-6 && render.closingRmsDbFS < -60, "Loop boundary is not silent");
  return { render, limiting, gains: anchors.map(({ gain }) => gain) };
}
