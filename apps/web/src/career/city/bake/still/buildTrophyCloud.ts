import { buildTrophyParts } from "@/career/city/bake/still/buildTrophyParts";
import { trophyModel } from "@/career/city/bake/still/trophyModel";
import { bakeSurfaces } from "@/career/journey/trail/bake/bakeSurfaces";
import { buildSplatCloud } from "@/career/journey/trail/bake/buildSplatCloud";
import { packSurfaces } from "@/career/journey/trail/bake/packSurfaces";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { sceneryFloor } from "@/career/journey/trail/bake/scenery/sceneryFloor";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";

const TOWARDS_CAMERA = 1.43;
const DETAIL = 0.5;
const LAMP = { position: [2.3, 2.7, -0.8], reach: 5 } as const;

export function buildTrophyCloud(): SplatCloud {
  const trophy = placeSplatParts({ parts: buildTrophyParts(), turn: TOWARDS_CAMERA, at: [0, 0, 0] });
  const surfaces = bakeSurfaces({ parts: [...trophy, sceneryFloor], lamps: [LAMP], detail: DETAIL });
  return buildSplatCloud({ batches: [{ name: trophyModel, ...packSurfaces(surfaces) }] });
}
