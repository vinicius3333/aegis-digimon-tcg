type Params = { bytes: Uint8Array; fanCount: number };

export function unpackSplatFaces({ bytes, fanCount }: Params): Uint32Array {
  const rims = bytes.subarray(fanCount * 3);
  const rimCount = rims.length / 3;
  const faces = new Uint32Array((rimCount - fanCount) * 3);
  let hub = 0;
  let at = 0;
  let end = 0;

  function readRim(index: number): number {
    return hub - (rims[index]! + rims[rimCount + index]! * 256 + rims[rimCount * 2 + index]! * 65536);
  }

  for (let fan = 0; fan < fanCount; fan += 1) {
    hub += bytes[fanCount + fan]! + bytes[fanCount * 2 + fan]! * 256;
    const last = at + bytes[fan]! - 1;
    for (; at < last; at += 1) {
      faces[end] = hub;
      faces[end + 1] = readRim(at);
      faces[end + 2] = readRim(at + 1);
      end += 3;
    }
    at += 1;
  }
  return faces;
}
