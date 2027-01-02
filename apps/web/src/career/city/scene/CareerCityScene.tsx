import { type ReactNode, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import type { CityPlace } from "@/career/city/places/CityPlace";
import { buildCityKitInstances } from "@/career/city/scene/buildCityKitInstances";
import { buildCityModelInstances } from "@/career/city/scene/buildCityModelInstances";
import { CityCameraRig } from "@/career/city/scene/CityCameraRig";
import type { CityInset } from "@/career/city/scene/CityInset";
import { cityLampLooks } from "@/career/city/scene/cityLampLooks";
import { cityMoods } from "@/career/city/scene/cityMoods";
import type { CityCameraPose } from "@/career/city/scene/getCityCameraPose";
import { getOpenCityLots } from "@/career/city/scene/getOpenCityLots";
import { isCityGroupShown } from "@/career/city/scene/isCityGroupShown";
import { readCityView } from "@/career/city/scene/readCityView";
import { useCityCloud } from "@/career/city/scene/useCityCloud";
import { PixelPass } from "@/career/journey/trail/scene/PixelPass";
import { TrailKitSplats } from "@/career/journey/trail/scene/TrailKitSplats";
import { TrailRegionSplats } from "@/career/journey/trail/scene/TrailRegionSplats";
import type { TrailMood } from "@/career/journey/trail/TrailMood";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";

const MAXIMUM_PIXEL_RATIO = 2;
const SIGHT = 260;

type Props = {
  places: readonly CityPlace[];
  motion: TrailMotion;
  inset: CityInset;
  fixedPose?: CityCameraPose;
  theme: TrailSceneThemeEntry;
  mood?: TrailMood;
  readView?: typeof readCityView;
  reducedMotion: boolean;
  onLoadingChange: (isLoading: boolean) => void;
  children?: ReactNode;
};

export function CareerCityScene({
  places,
  motion,
  inset,
  fixedPose,
  theme,
  mood = cityMoods[theme.value],
  readView = readCityView,
  reducedMotion,
  onLoadingChange,
  children,
}: Props) {
  const city = useCityCloud();
  const moods = useMemo(() => [mood], [mood]);
  const isLoading = !city;
  const lots = useMemo(() => getOpenCityLots({ places }), [places]);
  const groups = useMemo(
    () => (city?.groups ?? []).filter(({ name }) => isCityGroupShown({ name, places })),
    [city, places],
  );
  const models = useMemo(() => buildCityModelInstances({ places }), [places]);
  const instances = useMemo(
    () => buildCityKitInstances({ places, placements: city?.placements ?? [] }),
    [places, city],
  );

  useEffect(() => onLoadingChange(isLoading), [isLoading, onLoadingChange]);
  useEffect(() => motion.wake(), [motion, inset, places]);

  if (!city) {
    return null;
  }
  const shared = { theme, reducedMotion };
  const scenery = { theme: cityLampLooks[theme.value], reducedMotion, mood };
  return (
    <Canvas
      aria-hidden="true"
      frameloop="demand"
      flat
      dpr={Math.min(MAXIMUM_PIXEL_RATIO, window.devicePixelRatio)}
      gl={{ antialias: false, alpha: false }}
      camera={{ fov: 30, near: 1, far: SIGHT }}
    >
      <CityCameraRig lots={lots} motion={motion} inset={inset} fixedPose={fixedPose} reducedMotion={reducedMotion} />
      {children}
      <TrailRegionSplats {...scenery} cloud={city} groups={groups} />
      <TrailKitSplats {...scenery} cloud={city} instances={instances} />
      <TrailKitSplats {...scenery} cloud={city} instances={models} />
      <PixelPass {...shared} readView={readView} moods={moods} />
    </Canvas>
  );
}
