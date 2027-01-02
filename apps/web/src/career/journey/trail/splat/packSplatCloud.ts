import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { packSplatFaces } from "@/career/journey/trail/splat/packSplatFaces";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";

export function packSplatCloud(cloud: SplatCloud): Uint8Array {
  const { place, look, light, faces, ...clear } = cloud;
  const packed = packSplatFaces(faces);
  const rest = { ...clear, fanCount: packed.fanCount, faceBytes: packed.bytes.length };
  const { count } = rest;
  const header = new TextEncoder().encode(JSON.stringify(rest));
  const bodyStart = splatPacking.headerBytes + header.length;
  const bytes = new Uint8Array(bodyStart + count * splatPacking.bytesPerSplat + packed.bytes.length);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, splatPacking.magic, true);
  view.setUint32(4, header.length, true);
  bytes.set(header, splatPacking.headerBytes);
  let offset = bodyStart;
  for (let channel = 0; channel < 4; channel += 1) {
    let previous = 0;
    for (let index = 0; index < count; index += 1) {
      const value = place[index * 4 + channel]!;
      const step = ((value - previous + 98304) % 65536) - 32768;
      const change = step < 0 ? -2 * step - 1 : 2 * step;
      bytes[offset + index] = change & 255;
      bytes[offset + count + index] = change >> 8;
      previous = value;
    }
    offset += count * 2;
  }
  for (const source of [look, light]) {
    for (let channel = 0; channel < 4; channel += 1) {
      for (let index = 0; index < count; index += 1) {
        bytes[offset + index] = source[index * 4 + channel]!;
      }
      offset += count;
    }
  }
  bytes.set(packed.bytes, offset);
  return bytes;
}
