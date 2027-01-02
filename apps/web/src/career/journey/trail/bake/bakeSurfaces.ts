import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { buildShapeMesh } from "@/career/journey/trail/bake/buildShapeMesh";
import { type SceneDistance, createSceneDistance } from "@/career/journey/trail/bake/createSceneDistance";
import { cutPaintBorders } from "@/career/journey/trail/bake/cutPaintBorders";
import { keepUsedPoints } from "@/career/journey/trail/bake/keepUsedPoints";
import type { SplatLamp, SplatPart, SurfacePoint } from "@/career/journey/trail/bake/SplatPart";
import { SplatBone } from "@/career/journey/trail/splat/SplatBone";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { splatLight } from "@/career/journey/trail/splat/splatLight";

const DEFAULT_SPACING = 0.06;
const BURIED = -0.02;
const BURIED_IN_MOVING_PART = -0.06;
const OPEN_REACHES = [0.1, 0.32, 0.8] as const;
const OPEN_WEIGHTS = [0.4, 0.3, 0.22] as const;
const SUN_REACH = 16;
const SUN_SHARPNESS = 9;
const LAMP_SHARPNESS = 6;
const LAMP_CLEARANCE = 0.5;
const FENCE_FEATHER = 1;
const LIFT = 0.03;
const UNDER_ARCH_OPENNESS = 0.72;
const TURNING_OPENNESS = 0.9;
const SHINING: readonly SplatKind[] = [SplatKind.GLOW.value, SplatKind.BLINK.value];

type RayParams = {
  scene: SceneDistance;
  point: SurfacePoint;
  direction: readonly [number, number, number];
  reach: number;
  sharpness: number;
};

type LampParams = { scene: SceneDistance; point: SurfacePoint; lamps: readonly SplatLamp[] };

type HiddenParams = { scene: SceneDistance; point: SurfacePoint; part: SplatPart };

type SurfaceParams = { scene: SceneDistance; part: SplatPart; spacing: number };

type OpenMesh = { points: SurfacePoint[]; faces: number[]; buried: ReadonlySet<SurfacePoint> };

type BuriedParams = { splats: readonly BakedSplat[]; faces: readonly number[]; isBuriedAt: (index: number) => boolean };

type Params = {
  parts: readonly SplatPart[];
  lamps: readonly SplatLamp[];
  detail?: number;
};

function getClearance({ scene, point, direction, reach, sharpness }: RayParams): number {
  const startX = point.position[0] + point.normal[0] * LIFT;
  const startY = point.position[1] + point.normal[1] * LIFT;
  const startZ = point.position[2] + point.normal[2] * LIFT;
  let clearance = 1;
  let travel = 0.08;
  while (travel < reach) {
    const distance = scene.measure(
      startX + direction[0] * travel,
      startY + direction[1] * travel,
      startZ + direction[2] * travel,
    );
    if (distance < 0.006) {
      return 0;
    }
    clearance = Math.min(clearance, (sharpness * distance) / travel);
    travel += Math.min(0.9, Math.max(0.04, distance));
  }
  return clearance;
}

function getOpenness({ scene, point }: Pick<RayParams, "scene" | "point">): number {
  const [x, y, z] = point.position;
  const [normalX, normalY, normalZ] = point.normal;
  let blocked = 0;
  OPEN_REACHES.forEach((reach, index) => {
    const distance = scene.measure(x + normalX * reach, y + normalY * reach, z + normalZ * reach);
    blocked += OPEN_WEIGHTS[index]! * Math.max(0, 1 - distance / reach);
  });
  return Math.max(0, 1 - blocked);
}

function getSunlight({ scene, point }: Pick<RayParams, "scene" | "point">): number {
  const facing = point.normal[0] * splatLight[0] + point.normal[1] * splatLight[1] + point.normal[2] * splatLight[2];
  return facing <= 0
    ? 0
    : getClearance({ scene, point, direction: splatLight, reach: SUN_REACH, sharpness: SUN_SHARPNESS });
}

function getFenceShare({ lamp: { fence }, point }: { lamp: SplatLamp; point: SurfacePoint }): number {
  const [x, , z] = point.position;
  if (!fence) {
    return 1;
  }
  const inside = Math.min(x - fence.low[0], fence.high[0] - x, z - fence.low[1], fence.high[1] - z);
  return Math.min(1, Math.max(0, inside / FENCE_FEATHER));
}

function getLamplight({ scene, point, lamps }: LampParams): number {
  let total = 0;
  for (const lamp of lamps) {
    const alongX = lamp.position[0] - point.position[0];
    const alongY = lamp.position[1] - point.position[1];
    const alongZ = lamp.position[2] - point.position[2];
    const distance = Math.hypot(alongX, alongY, alongZ);
    if (distance >= lamp.reach) {
      continue;
    }
    const direction = [alongX / distance, alongY / distance, alongZ / distance] as const;
    const facing = direction[0] * point.normal[0] + direction[1] * point.normal[1] + direction[2] * point.normal[2];
    const strength =
      (1 - distance / lamp.reach) ** 1.5 * Math.max(0, facing * 0.75 + 0.25) * getFenceShare({ lamp, point });
    if (strength > 0.02) {
      total +=
        strength *
        getClearance({ scene, point, direction, reach: distance - LAMP_CLEARANCE, sharpness: LAMP_SHARPNESS });
    }
  }
  return Math.min(1, total);
}

function isUnderArch({ scene, point, part }: HiddenParams): boolean {
  return (
    part.bone !== SplatBone.FADE.value &&
    scene
      .findPartsNear(point.position)
      .some((other) => other.bone === SplatBone.FADE.value && other.shape.measure(...point.position) < 0.3)
  );
}

function isBuried({ scene, point, part }: HiddenParams): boolean {
  return scene.findPartsNear(point.position).some((other) => {
    const isFadingAway = other.bone === SplatBone.FADE.value && part.bone !== SplatBone.FADE.value;
    if (other === part || isFadingAway) {
      return false;
    }
    const limit = (other.bone ?? 0) === (part.bone ?? 0) ? BURIED : BURIED_IN_MOVING_PART;
    return other.shape.measure(...point.position) < limit;
  });
}

function buildOpenMesh({ scene, part, spacing }: SurfaceParams): OpenMesh {
  const { points, faces } = buildShapeMesh({ shape: part.shape, spacing });
  if (part.isTurningThroughGround) {
    return { points, faces, buried: new Set() };
  }
  const buried = new Set(points.filter((point) => isBuried({ scene, point, part })));
  const open: number[] = [];
  for (let first = 0; first < faces.length; first += 3) {
    const face = faces.slice(first, first + 3);
    if (!face.every((index) => buried.has(points[index]!))) {
      open.push(...face);
    }
  }
  return { ...keepUsedPoints({ points, faces: open }), buried };
}

function lightBuriedSplats({ splats, faces, isBuriedAt }: BuriedParams): BakedSplat[] {
  const seen = new Map<number, Set<number>>();
  for (let first = 0; first < faces.length; first += 3) {
    const corners = faces.slice(first, first + 3);
    const open = corners.filter((index) => !isBuriedAt(index));
    for (const index of corners.filter(isBuriedAt)) {
      seen.set(index, new Set([...(seen.get(index) ?? []), ...open]));
    }
  }
  return splats.map((splat, index) => {
    const beside = [...(seen.get(index) ?? [])].map((other) => splats[other]!);
    const getMean = (light: "openness" | "sun" | "lamp") =>
      beside.reduce((total, other) => total + other[light], 0) / beside.length;
    return beside.length === 0
      ? splat
      : { ...splat, openness: getMean("openness"), sun: getMean("sun"), lamp: getMean("lamp") };
  });
}

export function bakeSurfaces({ parts, lamps, detail = 1 }: Params): BakedSurface[] {
  const scene = createSceneDistance(parts.filter((part) => !SHINING.includes(part.kind ?? SplatKind.LIT.value)));
  return parts
    .filter(({ isGhost }) => !isGhost)
    .map((part): BakedSurface => {
      const kind = part.kind ?? SplatKind.LIT.value;
      const isLit = kind === SplatKind.LIT.value;
      const spacing = (part.spacing ?? DEFAULT_SPACING) * detail;
      const { points, faces, buried } = buildOpenMesh({ scene, part, spacing });
      const splats = points.map((point) => ({
        ...point,
        color: typeof part.paint === "number" ? part.paint : part.paint(point),
        openness: !isLit
          ? 1
          : part.isTurningThroughGround
            ? TURNING_OPENNESS
            : Math.max(getOpenness({ scene, point }), isUnderArch({ scene, point, part }) ? UNDER_ARCH_OPENNESS : 0),
        sun: !isLit || part.isTurningThroughGround ? 1 : getSunlight({ scene, point }),
        lamp: isLit ? getLamplight({ scene, point, lamps }) : 1,
        kind,
        bone: part.bone ?? 0,
        sway: part.sway?.(point.position) ?? 0,
        phase: part.phase ?? 0,
      }));
      const lit = lightBuriedSplats({ splats, faces, isBuriedAt: (index) => buried.has(points[index]!) });
      return {
        part,
        ...(typeof part.paint === "number"
          ? { splats: lit, faces }
          : cutPaintBorders({ splats: lit, faces, paint: part.paint })),
      };
    });
}
