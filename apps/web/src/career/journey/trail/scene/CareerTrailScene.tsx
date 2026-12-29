import { useEffect, useMemo, type RefObject } from "react";
import { Canvas } from "@react-three/fiber";
import { getTrailRegionPair } from "@/career/journey/trail/getTrailRegionPair";
import { buildTrailKitInstances } from "@/career/journey/trail/scene/buildTrailKitInstances";
import { TrailCameraRig } from "@/career/journey/trail/scene/TrailCameraRig";
import { TrailStandees } from "@/career/journey/trail/scene/TrailStandees";
import { TrailFarSplats } from "@/career/journey/trail/scene/TrailFarSplats";
import { TrailKitSplats } from "@/career/journey/trail/scene/TrailKitSplats";
import { TrailPixelPass } from "@/career/journey/trail/scene/TrailPixelPass";
import { TrailRegionSplats } from "@/career/journey/trail/scene/TrailRegionSplats";
import { useTrailSplats } from "@/career/journey/trail/splat/useTrailSplats";
import type { TrailLayout } from "@/career/journey/trail/TrailLayout";
import { trailMoods } from "@/career/journey/trail/trailMoods";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";
import type { TrailStopState } from "@/career/journey/trail/TrailStopState";

const MAXIMUM_PIXEL_RATIO = 2;
const SIGHT = 78;

type Props = {
  layout: TrailLayout;
  motion: TrailMotion;
  states: readonly TrailStopState[];
  selectedIndex: number;
  mistFrom: number;
  theme: TrailSceneThemeEntry;
  reducedMotion: boolean;
  pixelSize: number;
  stopElements: RefObject<Map<number, HTMLElement>>;
  onLoadingChange: (isLoading: boolean) => void;
};

export function CareerTrailScene({
  layout,
  motion,
  states,
  selectedIndex,
  mistFrom,
  theme,
  reducedMotion,
  stopElements,
  onLoadingChange,
}: Props) {
  const pair = getTrailRegionPair({ layout, stopIndex: selectedIndex }).join();
  const regionIds = useMemo(() => pair.split(","), [pair]);
  const { kit, far, regions } = useTrailSplats(regionIds);
  const moods = trailMoods[theme.value];
  const isLoading = !kit || !far || !regions[regionIds[0]!];

  const instances = useMemo(
    () => buildTrailKitInstances({ layout, states, placements: far?.placements ?? [], theme }),
    [layout, states, far, theme],
  );

  useEffect(() => onLoadingChange(isLoading), [isLoading, onLoadingChange]);
  useEffect(() => motion.wake(), [motion, regions]);

  if (!kit || !far) {
    return null;
  }
  const shared = { theme, reducedMotion };
  return (
    <Canvas
      className="career-trail__canvas"
      aria-hidden="true"
      frameloop="demand"
      flat
      dpr={Math.min(MAXIMUM_PIXEL_RATIO, window.devicePixelRatio)}
      gl={{ antialias: false, alpha: false }}
      camera={{ fov: 34, near: 1, far: SIGHT }}
    >
      <TrailCameraRig layout={layout} motion={motion} reducedMotion={reducedMotion} stopElements={stopElements} />
      <TrailFarSplats {...shared} cloud={far} moods={moods} detailedIds={Object.keys(regions)} />
      {Object.entries(regions).map(([id, cloud]) => (
        <TrailRegionSplats key={id} {...shared} cloud={cloud} mood={moods[id]!} />
      ))}
      <TrailKitSplats {...shared} cloud={kit} instances={instances} mood={moods[regionIds[0]!]!} />
      <TrailStandees
        layout={layout}
        states={states}
        selectedIndex={selectedIndex}
        theme={theme}
        moods={moods}
        reducedMotion={reducedMotion}
      />
      <TrailPixelPass {...shared} layout={layout} motion={motion} moods={moods} mistFrom={mistFrom} />
    </Canvas>
  );
}
