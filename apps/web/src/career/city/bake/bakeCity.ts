import { arenaGlobeLamps } from "@/career/city/bake/arenaGlobeLamps";
import { buildCityGroundParts } from "@/career/city/bake/buildCityGroundParts";
import { buildCityScenery } from "@/career/city/bake/buildCityScenery";
import { buildStarterStageParts } from "@/career/city/bake/buildStarterStageParts";
import { buildRegionPropParts } from "@/career/city/bake/buildings/buildRegionPropParts";
import { buildSiteParts } from "@/career/city/bake/buildings/buildSiteParts";
import { cityBuildings } from "@/career/city/bake/cityBuildings";
import { cityLamps } from "@/career/city/bake/cityLamps";
import { createCityGroundPainter } from "@/career/city/bake/createCityGroundPainter";
import { cutCityPlots } from "@/career/city/bake/cutCityPlots";
import { softenCityPlotEdges } from "@/career/city/bake/softenCityPlotEdges";
import { cityKitModels } from "@/career/city/places/cityKitModels";
import type { CityLot } from "@/career/city/places/CityLot";
import { CityLotId } from "@/career/city/places/CityLotId";
import { cityLots } from "@/career/city/places/cityLots";
import { CityLotStage } from "@/career/city/places/CityLotStage";
import { citySiteModel } from "@/career/city/places/citySiteModel";
import { cityServiceLots } from "@/career/city/places/cityServiceLots";
import { cityStarterRestModel } from "@/career/city/places/cityStarterRestModel";
import { cityStarterSpots } from "@/career/city/places/cityStarterSpots";
import { cityStarterStageModel } from "@/career/city/places/cityStarterStageModel";
import { getCityGroupName } from "@/career/city/places/getCityGroupName";
import { getCityYard } from "@/career/city/places/getCityYard";
import type { BakedSplat } from "@/career/journey/trail/bake/BakedSplat";
import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { bakeMotes } from "@/career/journey/trail/bake/bakeMotes";
import { bakeSurfaces } from "@/career/journey/trail/bake/bakeSurfaces";
import { buildSplatCloud } from "@/career/journey/trail/bake/buildSplatCloud";
import { packSurfaces } from "@/career/journey/trail/bake/packSurfaces";
import { pickSurface } from "@/career/journey/trail/bake/pickSurface";
import { buildTreeGhosts } from "@/career/journey/trail/bake/region/buildTreeGhosts";
import { bakeKitModels } from "@/career/journey/trail/bake/scenery/bakeKitModels";
import { buildLampPostParts } from "@/career/journey/trail/bake/scenery/buildLampPostParts";
import { createPlacePoint } from "@/career/journey/trail/bake/scenery/createPlacePoint";
import { placeSplatParts } from "@/career/journey/trail/bake/scenery/placeSplatParts";
import { sceneryFloor } from "@/career/journey/trail/bake/scenery/sceneryFloor";
import type { SplatLamp, SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { createTrailRandom } from "@/career/journey/trail/createTrailRandom";
import type { SplatCloud, SplatPlacement } from "@/career/journey/trail/splat/SplatCloud";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import { trailLampShape } from "@/career/journey/trail/trailLampShape";

const SEED = 20277;
const LAND = { low: [-40, -57], high: [40, 20] } as const;
const FAR_LAND = [
  { low: [-54, -57], high: [-40, -26] },
  { low: [40, -57], high: [54, -26] },
  { low: [-20, 20], high: [20, 47] },
] as const;
const LAND_TILE = 10;
const SEAM = 0.08;
const LOT_DETAIL = {
  [CityLotStage.BUILT.value]: 1.4,
  [CityLotStage.GROWN.value]: 1.25,
} as const;

const STARTER_LAMP: SplatLamp = { position: [0, 5.6, 2.4], reach: 7.5 };
const PAVING_TOP = 0.09;
const DOOR_LAMP = { height: 0.6, reach: 3.4, ahead: { service: 3, home: 2.2 } } as const;
const GLOBE_REACH = 3.6;

type Batch = { name: string; splats: readonly BakedSplat[]; faces: readonly number[] };

type LotParams = { lot: CityLot; sceneryLamps: readonly SplatLamp[]; detail: number };

type Params = { detail?: number };

const lampPosts = cityLamps.map(([x, z]): SplatPlacement => ({
  model: SplatModel.LAMP_POST.value,
  position: [x, 0, z],
  scale: 1,
}));
const lights = cityLamps.map(([x, z]): SplatLamp => ({
  position: [x - trailLampShape.armReach, trailLampShape.postHeight - 0.7, z],
  reach: trailLampShape.lightReach,
}));

function buildLampGhosts(): SplatPart[] {
  return lampPosts
    .flatMap(({ position }) => placeSplatParts({ parts: buildLampPostParts().slice(0, 2), turn: 0, at: position }))
    .map((part) => ({ ...part, isGhost: true }));
}

function isOnRestingPedestal({ position: [x, y, z] }: BakedSplat): boolean {
  return (
    y > PAVING_TOP && cityStarterSpots.sides.some((side) => Math.hypot(x - side.x, z - side.z) < side.radius + SEAM)
  );
}

function getLotLamps({ id, building: [x, z], turn, plot }: CityLot): SplatLamp[] {
  const toWorld = createPlacePoint({ at: [x, 0, z], turn });
  const ahead = cityServiceLots.includes(id) ? DOOR_LAMP.ahead.service : DOOR_LAMP.ahead.home;
  const globes = id === CityLotId.ARENA.value ? arenaGlobeLamps : [];
  return [
    { position: toWorld([0, DOOR_LAMP.height, ahead]), reach: DOOR_LAMP.reach, fence: plot },
    ...globes.map((globe) => ({ position: toWorld(globe), reach: GLOBE_REACH, fence: plot })),
  ];
}

function bakeLot({ lot, sceneryLamps, detail }: LotParams): Batch[] {
  const [x, z] = lot.building;
  const [yardX, yardZ] = getCityYard(lot);
  const building = placeSplatParts({ parts: cityBuildings[lot.id]!(), turn: lot.turn, at: [x, 0, z] });
  const prop = placeSplatParts({
    parts: buildRegionPropParts({ lotId: lot.id }),
    turn: lot.turn,
    at: [yardX, 0, yardZ],
  });
  const plain = buildCityGroundParts({ ...lot.plot, paint: createCityGroundPainter({}) });
  const builtGround = buildCityGroundParts({ ...lot.plot, paint: createCityGroundPainter({ builtLot: lot }) });
  const stages = [
    { stage: CityLotStage.PLAIN.value, parts: plain, lamps: [] },
    {
      stage: CityLotStage.BUILT.value,
      parts: [...builtGround, ...building],
      lamps: getLotLamps(lot),
    },
    {
      stage: CityLotStage.GROWN.value,
      parts: prop.length > 0 ? [...prop, ...[...building, ...plain].map((part) => ({ ...part, isGhost: true }))] : [],
      lamps: [],
    },
  ];
  return stages
    .filter(({ parts }) => parts.length > 0)
    .map(({ stage, parts, lamps }) => ({
      name: getCityGroupName({ lotId: lot.id, stage }),
      ...packSurfaces(
        softenCityPlotEdges({
          surfaces: bakeSurfaces({
            parts: [...parts, ...buildLampGhosts()],
            lamps: [...lights, ...sceneryLamps, ...lamps],
            detail: stage === CityLotStage.PLAIN.value ? 1 : LOT_DETAIL[stage] * detail,
          }),
          ground: [...plain, ...builtGround],
        }),
      ),
    }));
}

function getLandTile({ shape: { bounds }, bone }: SplatPart): string | undefined {
  const [x, , z] = bounds.low.map((value, axis) => (value + bounds.high[axis]!) / 2);
  return bone
    ? undefined
    : `land-${Math.floor((x! - LAND.low[0]) / LAND_TILE)}-${Math.floor((z! - LAND.low[1]) / LAND_TILE)}`;
}

export function bakeCity({ detail = 1 }: Params = {}): SplatCloud {
  const random = createTrailRandom({ seed: SEED });
  const { parts, lamps = [], motes = [], placements = [], motions = [] } = buildCityScenery({ random });
  const ground = [LAND, ...FAR_LAND].flatMap((area) =>
    buildCityGroundParts({ ...area, paint: createCityGroundPainter({}) }).map((part) => ({
      ...part,
      spacing: part.spacing! / detail,
    })),
  );
  const surfaces = bakeSurfaces({
    parts: [...ground, ...parts, ...buildTreeGhosts(placements), ...buildLampGhosts()],
    lamps: [...lights, ...lamps],
    detail,
  });
  const shared = cutCityPlots({ surfaces: softenCityPlotEdges({ surfaces, ground }), ground });
  const land = new Map<string, BakedSurface[]>();
  const moving: BakedSurface[] = [];
  for (const surface of shared) {
    const name = getLandTile(surface.part);
    const tile = name ? (land.get(name) ?? []) : moving;
    tile.push(surface);
    if (name) {
      land.set(name, tile);
    }
  }
  const lots = cityLots
    .filter(({ id }) => id in cityBuildings)
    .flatMap((lot) => bakeLot({ lot, sceneryLamps: lamps, detail }));
  const site = bakeSurfaces({
    parts: [...buildSiteParts(), sceneryFloor],
    lamps: [],
    detail,
  });
  const starters = bakeSurfaces({
    parts: buildStarterStageParts(),
    lamps: [STARTER_LAMP],
    detail,
  });
  const [focused, resting] = [false, true].map((isResting) =>
    packSurfaces(
      starters.map((surface) => pickSurface({ surface, isKept: (splat) => isOnRestingPedestal(splat) === isResting })),
    ),
  );
  return buildSplatCloud({
    placements: [...placements, ...lampPosts],
    motions,
    batches: [
      ...[...land.entries()].map(([name, pieces]) => ({ name, ...packSurfaces(pieces) })),
      ...lots,
      { name: citySiteModel, ...packSurfaces(site) },
      { name: cityStarterStageModel, ...focused! },
      { name: cityStarterRestModel, ...resting! },
      ...bakeKitModels({ names: cityKitModels, detail }),
      { name: "moving", ...packSurfaces(moving) },
    ],
    motes: bakeMotes({ motes, random: createTrailRandom({ seed: SEED }) }),
  });
}
