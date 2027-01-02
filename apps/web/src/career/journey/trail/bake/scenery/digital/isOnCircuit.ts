import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";

const TRACE = 0.13;
const PAD = 0.27;

type Params = { across: number; up: number; pitch: number };

type LatticeParams = { x: number; y: number; layer: number };

function readLattice({ x, y, layer }: LatticeParams): number {
  return getSplatNoise({ x: x + 200, y: y + 200, z: layer });
}

export function isOnCircuit({ across, up, pitch }: Params): boolean {
  const column = across / pitch;
  const row = up / pitch;
  const nearColumn = Math.round(column);
  const nearRow = Math.round(row);
  const offColumn = Math.abs(column - nearColumn);
  const offRow = Math.abs(row - nearRow);
  if (Math.hypot(offColumn, offRow) < PAD && readLattice({ x: nearColumn, y: nearRow, layer: 1 }) > 0.7) {
    return true;
  }
  return (
    (offColumn < TRACE && readLattice({ x: nearColumn, y: Math.floor(row), layer: 2 }) > 0.42) ||
    (offRow < TRACE && readLattice({ x: Math.floor(column), y: nearRow, layer: 3 }) > 0.58)
  );
}
