import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const SAMPLE_RATE = 44100;
const web = new URL("../../../apps/web/", import.meta.url);
const music = new URL("public/audio/music/", web);

function run(command, args, input) {
  const result = spawnSync(command, args, { input, maxBuffer: 16 * 1024 * 1024 });
  if (result.error || result.status !== 0) {
    throw result.error ?? new Error(result.stderr.toString());
  }
  return { stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

function measureFile(file) {
  const probe = JSON.parse(
    run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=sample_rate,channels", "-of", "json", file])
      .stdout,
  );
  const log = run("ffmpeg", ["-hide_banner", "-i", file, "-af", "astats=metadata=0:reset=0", "-f", "null", "-"]).stderr;
  const level = (name) => Number([...log.matchAll(new RegExp(`${name}: (-?[\\d.]+)`, "g"))].at(-1)?.[1]);
  const peakDbFS = level("Peak level dB");
  const rmsDbFS = level("RMS level dB");
  assert([peakDbFS, rmsDbFS].every(Number.isFinite), `Cannot measure ${file}`);
  return {
    seconds: Number(probe.format.duration),
    sampleRate: Number(probe.streams[0].sample_rate),
    channels: probe.streams[0].channels,
    peakDbFS,
    rmsDbFS,
    peak: 10 ** (peakDbFS / 20),
    rms: 10 ** (rmsDbFS / 20),
  };
}

async function updateJson(url, update) {
  const json = JSON.parse(await readFile(url, "utf8"));
  const before = JSON.stringify(json);
  update(json);
  if (JSON.stringify(json) !== before) {
    await writeFile(url, `${JSON.stringify(json, null, 2)}\n`);
  }
}

export async function publishTrack({ left, right, track: { id, file: name, generator, modifications, ...credits } }) {
  const file = new URL(name, music);
  const interleaved = new Float32Array(2 * left.length);
  for (let index = 0; index < left.length; index++) {
    interleaved[2 * index] = left[index];
    interleaved[2 * index + 1] = right[index];
  }
  run(
    "ffmpeg",
    [
      "-hide_banner",
      "-y",
      "-f",
      "f32le",
      "-ar",
      String(SAMPLE_RATE),
      "-ac",
      "2",
      "-i",
      "pipe:0",
      "-map_metadata",
      "-1",
      "-fflags",
      "+bitexact",
      "-flags:a",
      "+bitexact",
      "-codec:a",
      "libmp3lame",
      "-b:a",
      "128k",
      file.pathname,
    ],
    Buffer.from(interleaved.buffer),
  );
  const metrics = measureFile(file.pathname);
  assert(metrics.peak < 0.08 && Math.abs(metrics.seconds - left.length / SAMPLE_RATE) < 0.15, "Unsafe encoded output");
  const encoded = await readFile(file);
  const sha256 = createHash("sha256").update(encoded).digest("hex");
  const bytes = encoded.length;
  assert(bytes < 5e6, "Encoded track above 5 MB");
  const track = {
    id,
    file: name,
    ...credits,
    url: `/audio/music/${name}?v=${sha256.slice(0, 12)}`,
    generator,
    sha256,
    bytes,
    modifications,
    metrics,
  };
  const addTrack = (manifest) => {
    manifest.tracks[id] = track;
  };
  await updateJson(new URL("manifest.json", music), addTrack);
  await updateJson(new URL("src/design/musicManifest.json", web), addTrack);
  await updateJson(new URL("public/audio/manifest.json", web), (bank) => {
    bank.music.alternativeIds = [...new Set([...bank.music.alternativeIds, id])];
  });
  return track;
}
