const LONGEST_FAN = 255;
const LONGEST_STEP = 65535;

type Fan = { hub: number; rim: number[] };

type PackedFaces = { fanCount: number; bytes: Uint8Array };

function buildFans(faces: Uint32Array): Fan[] {
  const sides = new Map<number, [number, number][]>();
  for (let first = 0; first < faces.length; first += 3) {
    const corners = Array.from(faces.subarray(first, first + 3));
    const hub = Math.max(...corners);
    const at = corners.indexOf(hub);
    const side: [number, number] = [corners[(at + 1) % 3]!, corners[(at + 2) % 3]!];
    const known = sides.get(hub);
    if (known) {
      known.push(side);
    } else {
      sides.set(hub, [side]);
    }
  }
  const fans: Fan[] = [];
  for (const [hub, left] of [...sides].sort(([one], [other]) => one - other)) {
    while (left.length > 0) {
      const start = left.findIndex(([from]) => left.every(([, to]) => to !== from));
      const rim = [...left.splice(Math.max(0, start), 1)[0]!];
      let next = left.findIndex(([from]) => from === rim.at(-1));
      while (next >= 0 && rim.length < LONGEST_FAN) {
        rim.push(left.splice(next, 1)[0]![1]);
        next = left.findIndex(([from]) => from === rim.at(-1));
      }
      fans.push({ hub, rim });
    }
  }
  return fans;
}

export function packSplatFaces(faces: Uint32Array): PackedFaces {
  const fans = buildFans(faces);
  const rims = fans.flatMap(({ hub, rim }) => rim.map((index) => hub - index));
  const bytes = new Uint8Array((fans.length + rims.length) * 3);
  let previous = 0;
  fans.forEach(({ hub, rim }, index) => {
    const step = hub - previous;
    if (step > LONGEST_STEP) {
      throw new Error(`Points ${previous} to ${hub} lead no face, more than the ${LONGEST_STEP} the file can skip`);
    }
    bytes[index] = rim.length;
    bytes[fans.length + index] = step & 255;
    bytes[fans.length * 2 + index] = step >> 8;
    previous = hub;
  });
  const start = fans.length * 3;
  rims.forEach((back, index) => {
    bytes[start + index] = back & 255;
    bytes[start + rims.length + index] = (back >> 8) & 255;
    bytes[start + rims.length * 2 + index] = back >> 16;
  });
  return { fanCount: fans.length, bytes };
}
