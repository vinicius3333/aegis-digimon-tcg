import { BufferAttribute, BufferGeometry } from "three";
import { PackPiece } from "@/packOpening/scene/PackPiece";
import { getPackTearEdge } from "@/packOpening/scene/getPackTearEdge";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";
import { PACK_STRIP_RATIO } from "@/packOpening/scene/packStripRatio";

type Params = {
  piece: PackPiece;
  facing: 1 | -1;
};

type SurfaceParams = {
  x: number;
  y: number;
  facing: 1 | -1;
};

const HALF_HEIGHT = PACK_SHAPE.height / 2;
const TOP_SEAL = HALF_HEIGHT - PACK_SHAPE.height * PACK_STRIP_RATIO;
const BOTTOM_SEAL = -HALF_HEIGHT + PACK_SHAPE.height * 0.05;
const SWELL_DISTANCE = 0.6;
const SERRATION = 0.018;
const SHEET_GAP = 0.004;

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function getSurfacePoint({ x, y, facing }: SurfaceParams): [number, number, number] {
  const toSeal = Math.min(TOP_SEAL - y, y - BOTTOM_SEAL);
  const rise = Math.sin((clampUnit(toSeal / SWELL_DISTANCE) * Math.PI) / 2);
  const across = (1 - Math.abs((x / PACK_SHAPE.width) * 2) ** 3) ** 0.8;
  const pucker =
    toSeal > 0 ? Math.sin(x * 36 + Math.sin(y * 6) * 1.6) * 0.012 * Math.exp(-toSeal * 6) * clampUnit(toSeal * 20) : 0;
  const crease = Math.sin(y * 8 + x * 5) * Math.sin(x * 9 - y * 3) * 0.006 * rise;
  return [
    x * (1 - 0.035 * rise),
    y,
    facing * (SHEET_GAP + PACK_SHAPE.bulge * across * rise) + (pucker + crease * facing) * across,
  ];
}

export function buildPackSheetGeometry({ piece, facing }: Params): BufferGeometry {
  const { columns, width } = PACK_SHAPE;
  const strip = piece === PackPiece.STRIP.value;
  const rows = strip ? PackPiece.STRIP.rows : PackPiece.BODY.rows;
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= rows; row += 1) {
    for (let column = 0; column <= columns; column += 1) {
      const x = (column / columns - 0.5) * width;
      const tooth = (column % 2) * SERRATION;
      const bottom = strip ? getPackTearEdge(x) : -HALF_HEIGHT + tooth;
      const top = strip ? HALF_HEIGHT - tooth : getPackTearEdge(x);
      const y = bottom + (top - bottom) * (row / rows);
      positions.push(...getSurfacePoint({ x, y, facing }));
      coordinates.push(0.5 + (facing * x) / width, (y + HALF_HEIGHT) / PACK_SHAPE.height);
      if (row < rows && column < columns) {
        const corner = row * (columns + 1) + column;
        const above = corner + columns + 1;
        const quad = [corner, corner + 1, above + 1, corner, above + 1, above];
        indices.push(...(facing === 1 ? quad : quad.reverse()));
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(coordinates), 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
