import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";
import { unpackSplatFaces } from "@/career/journey/trail/splat/unpackSplatFaces";

type Header = Omit<SplatCloud, "place" | "look" | "light" | "faces"> & {
  fanCount: number;
  faceBytes: number;
};

export function unpackSplatCloud(bytes: Uint8Array): SplatCloud {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.byteLength < splatPacking.headerBytes || view.getUint32(0, true) !== splatPacking.magic) {
    throw new Error("The file is not a trail splat cloud");
  }
  const bodyStart = splatPacking.headerBytes + view.getUint32(4, true);
  const text = new TextDecoder().decode(bytes.subarray(splatPacking.headerBytes, bodyStart));
  const { fanCount, faceBytes, ...header } = JSON.parse(text) as Header;
  const { count } = header;
  const splatsEnd = bodyStart + count * splatPacking.bytesPerSplat;
  if (bytes.byteLength !== splatsEnd + faceBytes) {
    throw new Error("The trail splat cloud is incomplete");
  }
  const place = new Uint16Array(count * 4);
  const look = new Uint8Array(count * 4);
  const light = new Uint8Array(count * 4);
  let offset = bodyStart;
  for (let channel = 0; channel < 4; channel += 1) {
    let value = 0;
    for (let index = 0; index < count; index += 1) {
      const change = bytes[offset + index]! + bytes[offset + count + index]! * 256;
      value = (value + (change % 2 === 1 ? -(change + 1) / 2 : change / 2)) & 65535;
      place[index * 4 + channel] = value;
    }
    offset += count * 2;
  }
  for (const target of [look, light]) {
    for (let channel = 0; channel < 4; channel += 1) {
      for (let index = 0; index < count; index += 1) {
        target[index * 4 + channel] = bytes[offset + index]!;
      }
      offset += count;
    }
  }
  return {
    ...header,
    place,
    look,
    light,
    faces: unpackSplatFaces({ bytes: bytes.subarray(splatsEnd), fanCount }),
  };
}
