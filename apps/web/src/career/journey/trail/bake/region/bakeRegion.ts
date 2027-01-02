import type { BakedSurface } from "@/career/journey/trail/bake/BakedSurface";
import { bakeMotes } from "@/career/journey/trail/bake/bakeMotes";
import { bakeSurfaces } from "@/career/journey/trail/bake/bakeSurfaces";
import { buildSplatCloud } from "@/career/journey/trail/bake/buildSplatCloud";
import { createSceneDistance } from "@/career/journey/trail/bake/createSceneDistance";
import { mergeSurfaces } from "@/career/journey/trail/bake/mergeSurfaces";
import { buildRegionGroundParts } from "@/career/journey/trail/bake/region/buildRegionGroundParts";
import { buildStopGhosts } from "@/career/journey/trail/bake/region/buildStopGhosts";
import { buildTreeGhosts } from "@/career/journey/trail/bake/region/buildTreeGhosts";
import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { createGroundPainter } from "@/career/journey/trail/bake/region/createGroundPainter";
import { createRegionGround } from "@/career/journey/trail/bake/region/createRegionGround";
import { createRockPainter } from "@/career/journey/trail/bake/region/createRockPainter";
import { getSplatTile } from "@/career/journey/trail/bake/region/getSplatTile";
import { pickRegionSpots } from "@/career/journey/trail/bake/region/pickRegionSpots";
import type { RegionPoint, RegionSite } from "@/career/journey/trail/bake/region/RegionPlan";
import { regionPlans } from "@/career/journey/trail/bake/region/regionPlans";
import { buildScrubParts } from "@/career/journey/trail/bake/scenery/buildScrubParts";
import { createSdfSphere } from "@/career/journey/trail/bake/sdf/createSdfSphere";
import { joinSdfShapes } from "@/career/journey/trail/bake/sdf/joinSdfShapes";
import { simplifySurface } from "@/career/journey/trail/bake/simplifySurface";
import type { SplatPart } from "@/career/journey/trail/bake/SplatPart";
import { splitSurface } from "@/career/journey/trail/bake/splitSurface";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";
import { createTrailRandom } from "@/career/journey/trail/createTrailRandom";
import { getTrailLampSpot } from "@/career/journey/trail/getTrailLampSpot";
import { getTrailRegionReach } from "@/career/journey/trail/getTrailRegionReach";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import { trailLampShape } from "@/career/journey/trail/trailLampShape";
import { trailPathShape } from "@/career/journey/trail/trailPathShape";

const SKY_HEIGHT = 26;
const USUAL_LENGTH = 22;
const MOTE_SEED = 77;
const USUAL_SPACING = 0.06;
const SCENERY_SPACING = 1.75;
const TERRAIN_SPACING = 1.4;
const THIN_SPACING = 0.04;
const TUFT_SPACING = 0.056;

function widenSpacing({ spacing = USUAL_SPACING }: SplatPart): number {
  return spacing < THIN_SPACING ? spacing : spacing * SCENERY_SPACING;
}

function buildTufts(site: RegionSite): SplatPart[] {
  const { reach, random, stops } = site;
  const plan = regionPlans[stops[0]!.region.id]!;
  const count = ((plan.tufts ?? calmScenery.tufts) * (reach.end - reach.start)) / USUAL_LENGTH;
  return pickRegionSpots({ site, count, halfWidth: 17, trailRoom: calmScenery.tuftTrailRoom }).flatMap((point) =>
    buildScrubParts({
      at: site.getSpot(point),
      size: 0.32 + random() * 0.26,
      stems: 5,
      tones: plan.look.ground.tuft,
      thickness: 0.044,
      random,
    }).map((part) => ({ ...part, spacing: TUFT_SPACING })),
  );
}

function buildPebbles(site: RegionSite): SplatPart[] {
  const { random, stops, paintRock } = site;
  const plan = regionPlans[stops[0]!.region.id]!;
  const spots = pickRegionSpots({ site, count: plan.pebbles ?? calmScenery.pebbles, halfWidth: 16, trailRoom: 1.5 });
  return spots.length === 0
    ? []
    : [
        {
          shape: joinSdfShapes(
            spots.map((point) => createSdfSphere({ centre: site.getSpot(point), radius: 0.06 + random() ** 2 * 0.17 })),
          ),
          paint: paintRock,
          spacing: 0.045,
        },
      ];
}

type Params = { regionId: string; detail?: number };

export function bakeRegion({ regionId, detail = 1 }: Params): SplatCloud {
  const layout = careerTrailLayout;
  const span = layout.regions.find((entry) => entry.region.id === regionId)!;
  const plan = regionPlans[regionId]!;
  const before = layout.regions[span.index - 1];
  const reach = getTrailRegionReach({ layout, index: span.index });
  const stops = layout.stops.slice(span.firstStop, span.lastStop + 1);
  const origin = stops[0]!.distance - trailPathShape.stopGap;
  const random = createTrailRandom({ seed: 20261 + span.index });
  const isLast = span.index === layout.regions.length - 1;
  const ground = createRegionGround({ plan, reach, origin, isFirst: !before, isLast });
  const look = plan.look.ground;
  const lookBefore = regionPlans[before?.region.id ?? regionId]!.look.ground;
  const plainColors = new Set([look, lookBefore].flatMap(({ base, speck, path }) => [...base, speck, ...path]));
  const paint = createGroundPainter({
    ground,
    look,
    before: lookBefore,
    origin,
    paintGround: plan.paintGround,
  });

  function getSpot([x, along]: RegionPoint): TrailVector {
    return [x, ground.getHeight(x, along + origin), -along - origin];
  }

  const bare: RegionSite = {
    origin,
    reach,
    random,
    ground,
    stops,
    paintRock: createRockPainter(plan.look.rock),
    getSpot,
    drop: getSpot,
  };
  const terrainParts = [
    ...buildRegionGroundParts({ ground, reach, paint, plainColors }).map((part) => ({
      ...part,
      spacing: part.spacing! / detail,
    })),
    ...plan.buildTerrain(bare).map((part) => ({ ...part, spacing: (part.spacing ?? USUAL_SPACING) * TERRAIN_SPACING })),
  ];
  const terrain = createSceneDistance(terrainParts);
  const site: RegionSite = {
    ...bare,
    drop: ([x, along]) => {
      const z = -along - origin;
      let y = SKY_HEIGHT;
      for (let step = 0; step < 400; step += 1) {
        const gap = terrain.measure(x, y, z);
        if (gap < 0.01) {
          break;
        }
        y -= gap;
      }
      return [x, y, z];
    },
  };
  const { parts, lamps = [], motes = [], placements = [], motions = [], fade } = plan.buildScenery(site);
  const stopLamps = stops.map((stop) => {
    const [x, y, z] = getTrailLampSpot(stop);
    const position: TrailVector = [x - trailLampShape.armReach, y + trailLampShape.postHeight - 0.7, z];
    return { position, reach: trailLampShape.lightReach };
  });
  const surfaces = bakeSurfaces({
    parts: [
      ...terrainParts,
      ...buildStopGhosts(stops),
      ...buildTreeGhosts(placements),
      ...buildTufts(site),
      ...buildPebbles(site),
      ...parts.map((part) => ({ ...part, spacing: widenSpacing(part) })),
    ],
    lamps: [...stopLamps, ...lamps],
    detail,
  });
  const tiles = new Map<number, BakedSurface[]>();
  for (const surface of surfaces) {
    const split = splitSurface({
      surface: simplifySurface(surface),
      getTile: (splat) => getSplatTile({ splat, reach }),
    });
    for (const [tile, piece] of split) {
      const own = tiles.get(tile);
      if (own) {
        own.push(piece);
      } else {
        tiles.set(tile, [piece]);
      }
    }
  }
  return buildSplatCloud({
    placements,
    motions,
    fade,
    batches: [...tiles.entries()]
      .sort(([left], [right]) => left - right)
      .map(([tile, own]) => ({ name: `tile-${tile}`, ...mergeSurfaces(own) })),
    motes: bakeMotes({ motes, random: createTrailRandom({ seed: MOTE_SEED + span.index }) }),
  });
}
