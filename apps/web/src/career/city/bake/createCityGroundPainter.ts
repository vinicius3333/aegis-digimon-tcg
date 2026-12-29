import { cityPaths } from "@/career/city/bake/cityPaths";
import { cityPlaza } from "@/career/city/bake/cityPlaza";
import { cityTones } from "@/career/city/bake/cityTones";
import { createStripGap, type GroundStrip } from "@/career/city/bake/createStripGap";
import type { CityLot } from "@/career/city/places/CityLot";
import { cityServiceLots } from "@/career/city/places/cityServiceLots";
import { getCityYard } from "@/career/city/places/getCityYard";
import { getSplatNoise } from "@/career/journey/trail/bake/getSplatNoise";
import { calmScenery } from "@/career/journey/trail/bake/region/calmScenery";
import { regionPlans } from "@/career/journey/trail/bake/region/regionPlans";
import type { SplatPainter } from "@/career/journey/trail/bake/SplatPart";

const EDGE = 0.11;
const FRINGE = 0.12;
const STONE = { pitch: 1.15, radius: 0.2, above: 0.62, inset: 0.3 } as const;
const PAD_TILE = { pitch: 0.88, seam: 0.022 } as const;
const PAD = { service: 2.95, home: 1.75, link: 1.3, yard: 1.05 } as const;
const grass = regionPlans["native-forest"]!.look.ground;
const getOpenGap = createStripGap([
  ...cityPaths,
  { points: [[cityPlaza.x, cityPlaza.z]], halfWidth: cityPlaza.radius },
]);

type Params = { builtLot?: CityLot };

function isOnStone(x: number, z: number): boolean {
  const column = Math.floor(x / STONE.pitch);
  const row = Math.floor(z / STONE.pitch);
  const [isLaid, shiftX, shiftZ, size] = [11, 12, 13, 14].map((layer) =>
    getSplatNoise({ x: column + 200, y: layer, z: row + 200 }),
  ) as [number, number, number, number];
  const across = Math.abs(x / STONE.pitch - column - 0.38 - shiftX * 0.24);
  const along = Math.abs(z / STONE.pitch - row - 0.35 - shiftZ * 0.3);
  return isLaid > STONE.above && Math.max(across * 0.8 + along * 0.45, along) < STONE.radius * (0.6 + size * 0.5);
}

function isOnSeam(x: number, z: number): boolean {
  const row = Math.floor(z / PAD_TILE.pitch);
  const across = x / PAD_TILE.pitch + (row % 2) * 0.5;
  const along = z / PAD_TILE.pitch;
  const reach = Math.min(Math.abs(across - Math.round(across)), Math.abs(along - Math.round(along)));
  return reach * PAD_TILE.pitch < PAD_TILE.seam;
}

function getLotStrips(lot: CityLot): GroundStrip[] {
  const isService = cityServiceLots.includes(lot.id);
  return [
    { points: [lot.building], halfWidth: isService ? PAD.service : PAD.home },
    { points: [lot.building, lot.pedestal], halfWidth: PAD.link },
    ...(isService ? [] : [{ points: [lot.building, getCityYard(lot)], halfWidth: PAD.yard }]),
  ];
}

export function createCityGroundPainter({ builtLot }: Params): SplatPainter {
  const getPadGap = createStripGap(builtLot ? getLotStrips(builtLot) : []);
  return ({ position: [x, , z] }) => {
    const wobble = (getSplatNoise({ x: x * 1.6, y: 8, z: z * 1.6 }) - 0.5) * 0.14;
    const padGap = getPadGap(x, z) + wobble * 0.5;
    if (padGap < 0) {
      return padGap > -EDGE ? cityTones.padEdge : isOnSeam(x, z) ? cityTones.padSeam : cityTones.pad[0];
    }
    const gap = getOpenGap(x, z) + wobble;
    if (gap < 0) {
      if (gap > -EDGE) {
        return cityTones.pavingEdge;
      }
      return gap < -STONE.inset && isOnStone(x, z) ? cityTones.paving[1] : cityTones.paving[0];
    }
    if (Math.min(gap, padGap) < FRINGE) {
      return cityTones.grassEdge;
    }
    if (getSplatNoise({ x: x * 6, y: 3, z: z * 6 }) > calmScenery.speckAbove) {
      return grass.speck;
    }
    const patch = getSplatNoise({ x: x * calmScenery.groundPatch, y: 6, z: z * calmScenery.groundPatch });
    return patch > 0.55 ? grass.base[1] : grass.base[0];
  };
}
