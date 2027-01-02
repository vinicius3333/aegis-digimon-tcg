import { BufferAttribute, CylinderGeometry, PlaneGeometry, BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { StandeeShape } from "@/career/standee/StandeeShape";
import { standeePart } from "@/career/standee/standeePart";

const FULL_HEIGHT = 383;
const THICKNESS = { usual: 18, showcase: 32 } as const;
const BASE = { radius: 122, height: 16, depth: 0.8, sides: 48 } as const;
const SLOT_DEPTH = 7;
const SHADOW = { width: 378, depth: 317, x: 10, y: 3, z: 12 } as const;

type Params = { shape: StandeeShape; lean: number; isShowcase?: boolean };

type EdgeParams = { shape: StandeeShape; thickness: number };

function readOutline(outline: string): [number, number][] {
  const values = outline.split(" ").map(Number);
  return Array.from({ length: values.length / 2 }, (_, index) => [values[index * 2]!, values[index * 2 + 1]!]);
}

function buildEdge({ shape, thickness }: EdgeParams): BufferGeometry {
  const { left, bottom, width, height } = shape;
  const points = readOutline(shape.outline);
  const area = points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length]!;
    return sum + x * nextY - nextX * y;
  }, 0);
  const outward = Math.sign(area);
  const half = thickness / 2;
  const positions: number[] = [];
  const normals: number[] = [];
  const coordinates: number[] = [];
  points.forEach(([x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length]!;
    const length = Math.hypot(nextX - x, nextY - y) || 1;
    const normal = [(outward * (nextY - y)) / length, (outward * (x - nextX)) / length, 0];
    const near = [x, y, half];
    const far = [x, y, -half];
    const nextNear = [nextX, nextY, half];
    const nextFar = [nextX, nextY, -half];
    const corners =
      outward > 0 ? [near, far, nextNear, nextNear, far, nextFar] : [near, nextNear, far, nextNear, nextFar, far];
    for (const corner of corners) {
      positions.push(...corner);
      normals.push(...normal);
      coordinates.push((corner[0]! - left) / width, (corner[1]! - bottom) / height);
    }
  });
  const edge = new BufferGeometry();
  edge.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  edge.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  edge.setAttribute("uv", new BufferAttribute(new Float32Array(coordinates), 2));
  return edge;
}

function buildFlat({ width, depth }: { width: number; depth: number }): BufferGeometry {
  return new PlaneGeometry(width, depth).rotateX(-Math.PI / 2);
}

export function buildStandeeGeometry({ shape, lean, isShowcase = false }: Params): BufferGeometry {
  const thickness = isShowcase ? THICKNESS.showcase : THICKNESS.usual;
  const { left, bottom, width, height } = shape;
  const shadow = buildFlat(SHADOW).translate(SHADOW.x, SHADOW.y, SHADOW.z);
  const base = new CylinderGeometry(BASE.radius, BASE.radius * 1.02, BASE.height, BASE.sides, 1, true)
    .scale(1, 1, BASE.depth)
    .translate(0, BASE.height / 2, 0);
  const lid = buildFlat({ width: BASE.radius * 2, depth: BASE.radius * 2 * BASE.depth }).translate(0, BASE.height, 0);
  const edge = buildEdge({ shape, thickness }).rotateX(-lean).translate(0, SLOT_DEPTH, 0);
  const face = new PlaneGeometry(width, height)
    .translate(left + width / 2, bottom + height / 2, thickness / 2)
    .rotateX(-lean)
    .translate(0, SLOT_DEPTH, 0);
  const parts = [
    { geometry: shadow, part: standeePart.shadow },
    { geometry: base, part: standeePart.base },
    { geometry: lid, part: standeePart.lid },
    { geometry: edge, part: standeePart.edge },
    { geometry: face, part: standeePart.face },
  ].map(({ geometry, part }) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const count = flat.getAttribute("position").count;
    return flat.setAttribute("part", new BufferAttribute(new Float32Array(count).fill(part), 1));
  });
  return mergeGeometries(parts).scale(1 / FULL_HEIGHT, 1 / FULL_HEIGHT, 1 / FULL_HEIGHT);
}
