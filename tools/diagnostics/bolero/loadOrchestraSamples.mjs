import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const SAMPLE_RATE = 44100;
const SUSTAIN_THRESHOLD_DECIBELS = -8;
const catalog = JSON.parse(await readFile(new URL("orchestraSamples.json", import.meta.url), "utf8"));
const cache = path.join(tmpdir(), `aegis-vsco-${catalog.commit.slice(0, 12)}`);

async function fetchSample({ path: source, sha256 }) {
  const isIntact = (bytes) => createHash("sha256").update(bytes).digest("hex") === sha256;
  const file = path.join(cache, `${sha256}.wav`);
  const cached = await readFile(file).catch(() => undefined);
  if (cached && isIntact(cached)) {
    return file;
  }
  const url = `https://raw.githubusercontent.com/${catalog.repository}/${catalog.commit}/${source.split("/").map(encodeURIComponent).join("/")}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
  assert(response.ok, `Download failed: ${url} (${response.status})`);
  const bytes = Buffer.from(await response.arrayBuffer());
  assert(isIntact(bytes), `Unexpected content: ${source}`);
  await writeFile(file, bytes);
  return file;
}

function decodeSample(file) {
  const result = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-ac", "2", "-ar", String(SAMPLE_RATE), "-f", "f32le", "-"],
    { maxBuffer: 256 * 1024 * 1024 },
  );
  if (result.error || result.status !== 0) {
    throw result.error ?? new Error(result.stderr.toString());
  }
  const interleaved = new Float32Array(Uint8Array.from(result.stdout).buffer);
  const length = interleaved.length / 2;
  const channels = [new Float32Array(length), new Float32Array(length)];
  for (let index = 0; index < length; index++) {
    channels[0][index] = interleaved[2 * index];
    channels[1][index] = interleaved[2 * index + 1];
  }
  return channels;
}

function getPower({ channels, first, end }) {
  let sum = 0;
  for (const channel of channels) {
    for (let index = first; index < Math.min(end, channel.length); index++) {
      sum += channel[index] ** 2;
    }
  }
  return sum / (channels.length * Math.max(1, Math.min(end, channels[0].length) - first));
}

function centerChannels(channels) {
  const powers = channels.map((channel) => getPower({ channels: [channel], first: 0, end: channel.length }));
  const mean = (powers[0] + powers[1]) / 2;
  channels.forEach((channel, side) => {
    const gain = Math.sqrt(mean / powers[side]);
    for (let index = 0; index < channel.length; index++) {
      channel[index] *= gain;
    }
  });
}

function findStart({ channels, isSustained }) {
  const step = Math.round(0.01 * SAMPLE_RATE);
  const powers = [];
  for (let first = 0; first + step <= channels[0].length; first += step) {
    powers.push(getPower({ channels, first, end: first + step }));
  }
  const loudest = Math.max(...powers);
  if (!isSustained) {
    const attack = powers.findIndex((power) => power > loudest * 0.01);
    return { first: Math.max(0, (attack - 1) * step), level: Math.sqrt(loudest) };
  }
  const heard = powers.findIndex((power) => power > loudest * 0.05);
  const level = getPower({
    channels,
    first: heard * step + Math.round(0.15 * SAMPLE_RATE),
    end: heard * step + Math.round(1.5 * SAMPLE_RATE),
  });
  const attack = powers.findIndex((power) => power > level * 10 ** (SUSTAIN_THRESHOLD_DECIBELS / 10));
  return { first: Math.max(0, (attack - 2) * step), level: Math.sqrt(level) };
}

export async function loadOrchestraSamples() {
  await mkdir(cache, { recursive: true });
  const instruments = new Map();
  for (const { instrument, isSustained, samples } of catalog.instruments) {
    const loaded = [];
    for (const sample of samples) {
      const channels = decodeSample(await fetchSample(sample));
      centerChannels(channels);
      loaded.push({ channels, pitch: sample.pitch, ...findStart({ channels, isSustained }) });
    }
    instruments.set(instrument, { isSustained, samples: loaded });
  }
  return instruments;
}
