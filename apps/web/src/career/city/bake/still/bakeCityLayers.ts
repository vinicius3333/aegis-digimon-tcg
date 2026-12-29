import { Vector3 } from "three";
import { CityMotion } from "@/career/city/backdrop/CityMotion";
import { type BakedStillLayers, bakeStillLayers } from "@/career/city/bake/still/bakeStillLayers";
import { cityBackdropViews } from "@/career/city/bake/still/cityBackdropViews";
import { cityStillLife } from "@/career/city/bake/still/cityStillLife";
import { pickStillTrees } from "@/career/city/bake/still/pickStillTrees";
import { renderCityStill } from "@/career/city/bake/still/renderCityStill";
import { stillPlaces } from "@/career/city/bake/still/stillPlaces";
import type { TrailStillKind } from "@/career/journey/trail/bake/still/TrailStillKind";
import { loadSplatCloud } from "@/career/journey/trail/splat/loadSplatCloud";

const CITY = "file-city";
const UP = new Vector3(0, 1, 0);

type Params = { container: HTMLElement; name: string; kind: TrailStillKind };

export async function bakeCityLayers({ container, name, kind }: Params): Promise<BakedStillLayers> {
  const city = await loadSplatCloud({ name: CITY, signal: new AbortController().signal });
  return bakeStillLayers({
    show: renderCityStill({ container, name, kind, views: cityBackdropViews[name] }),
    getCandidates: (camera) => [
      ...pickStillTrees({ ...city, camera }).map((box) => ({ motion: CityMotion.STILL.value, box, isTree: true })),
      ...cityStillLife.cuts.map(({ motion, place, low, high, leftOutOf }) => ({
        motion,
        isLeftOut: leftOutOf?.includes(name),
        box: { ...stillPlaces[place], low, high },
      })),
    ],
    glows: cityStillLife.lights.map(({ glow, place, at, radius }) => {
      const { origin, turn } = stillPlaces[place];
      const { x, y, z } = new Vector3(...at).applyAxisAngle(UP, turn).add(new Vector3(...origin));
      return { glow, centre: [x, y, z], radius };
    }),
  });
}
