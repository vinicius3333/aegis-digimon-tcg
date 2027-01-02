import { useEffect, useMemo, type RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import { cityStarterRestModel } from "@/career/city/places/cityStarterRestModel";
import { cityStarterSpots } from "@/career/city/places/cityStarterSpots";
import { cityStarterStageModel } from "@/career/city/places/cityStarterStageModel";
import { getCityPlaces } from "@/career/city/places/getCityPlaces";
import { buildCityKitInstances } from "@/career/city/scene/buildCityKitInstances";
import type { CityInset } from "@/career/city/scene/CityInset";
import { cityLampLooks } from "@/career/city/scene/cityLampLooks";
import { cityMoods } from "@/career/city/scene/cityMoods";
import { isCityGroupShown } from "@/career/city/scene/isCityGroupShown";
import { readCityView } from "@/career/city/scene/readCityView";
import { useCityCloud } from "@/career/city/scene/useCityCloud";
import type { CityStarter } from "@/career/city/scene/starters/CityStarter";
import { CityStarterStandee } from "@/career/city/scene/starters/CityStarterStandee";
import { cityStarterFocus } from "@/career/city/scene/starters/cityStarterFocus";
import { CityStarterRig } from "@/career/city/scene/starters/CityStarterRig";
import { getCityStarterTurn } from "@/career/city/scene/starters/getCityStarterTurn";
import { PixelPass } from "@/career/journey/trail/scene/PixelPass";
import { TrailKitSplats } from "@/career/journey/trail/scene/TrailKitSplats";
import { TrailRegionSplats } from "@/career/journey/trail/scene/TrailRegionSplats";
import { SplatModel } from "@/career/journey/trail/splat/SplatModel";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";

const MAXIMUM_PIXEL_RATIO = 2;
const SIGHT = 260;
const PLAIN = "#ffffff";
const STAGE_REACH = 4;
const newCity = getCityPlaces({ victories: [], next: undefined });
const RING = "#ffc83d";
const RESTING_LAMP = 0.25;
const focusedPedestals = [{ model: cityStarterStageModel, position: cityStarterSpots.stage, scale: 1, tint: RING }];
const restingPedestals = [{ model: cityStarterRestModel, position: cityStarterSpots.stage, scale: 1, tint: PLAIN }];

type Props = {
  starters: readonly CityStarter[];
  focused: string;
  motion: TrailMotion;
  inset?: CityInset;
  theme: TrailSceneThemeEntry;
  reducedMotion: boolean;
  standElements: RefObject<Map<string, HTMLElement>>;
  onReady: () => void;
};

export function CityStarterScene({
  starters,
  focused,
  motion,
  inset,
  theme,
  reducedMotion,
  standElements,
  onReady,
}: Props) {
  const city = useCityCloud();
  const mood = cityMoods[theme.value];
  const lamps = cityLampLooks[theme.value];
  const moods = useMemo(() => [mood], [mood]);
  const focusedIndex = Math.max(
    0,
    starters.findIndex(({ id }) => id === focused),
  );
  const isReady = Boolean(city);
  const groups = useMemo(
    () => (city?.groups ?? []).filter(({ name }) => isCityGroupShown({ name, places: newCity })),
    [city],
  );
  const instances = useMemo(() => {
    const placements = (city?.placements ?? []).filter(
      ({ model, position }) =>
        model !== SplatModel.LAMP_POST.value || Math.abs(position[2] - cityStarterSpots.stage[2]) > STAGE_REACH,
    );
    return buildCityKitInstances({ places: newCity, placements });
  }, [city]);

  const resting = useMemo(() => {
    const [red, green, blue] = mood.night;
    const share = cityStarterFocus.restingLight;
    return {
      mood: { ...mood, night: [red * share, green * share, blue * share] as const },
      theme: { ...lamps, lampStrength: lamps.lampStrength * RESTING_LAMP },
    };
  }, [mood, lamps]);

  useEffect(() => {
    if (isReady) {
      onReady();
    }
  }, [isReady, onReady]);
  useEffect(() => {
    motion.touchedAt = performance.now();
    motion.wake();
  }, [motion, inset, focused]);

  if (!city) {
    return null;
  }
  const shared = { theme, reducedMotion };
  const scenery = { theme: lamps, reducedMotion, mood };
  return (
    <Canvas
      aria-hidden="true"
      frameloop="demand"
      flat
      dpr={Math.min(MAXIMUM_PIXEL_RATIO, window.devicePixelRatio)}
      gl={{ antialias: false, alpha: false }}
      camera={{ fov: 30, near: 1, far: SIGHT }}
    >
      <CityStarterRig
        starters={starters}
        focusedIndex={focusedIndex}
        motion={motion}
        inset={inset}
        reducedMotion={reducedMotion}
        standElements={standElements}
      />
      <TrailRegionSplats {...scenery} cloud={city} groups={groups} />
      <TrailKitSplats {...scenery} cloud={city} instances={instances} />
      <TrailKitSplats {...scenery} cloud={city} instances={focusedPedestals} />
      <TrailKitSplats {...scenery} {...resting} cloud={city} instances={restingPedestals} />
      {starters.map((starter, index) => (
        <CityStarterStandee
          key={starter.id}
          starter={starter}
          turn={getCityStarterTurn({ index, focusedIndex })}
          light={theme.cardLight}
          night={mood.night}
          reducedMotion={reducedMotion}
        />
      ))}
      <PixelPass {...shared} readView={readCityView} moods={moods} />
    </Canvas>
  );
}
