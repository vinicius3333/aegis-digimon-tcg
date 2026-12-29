import { useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { StillCutter } from "@/career/city/bake/still/StillCutter";
import type { StillShot } from "@/career/city/bake/still/StillShot";
import { careerTrailLayout } from "@/career/journey/trail/careerTrailLayout";
import { createTrailMotion } from "@/career/journey/trail/createTrailMotion";
import { buildTrailKitInstances } from "@/career/journey/trail/scene/buildTrailKitInstances";
import { StillLens } from "@/career/journey/trail/bake/still/StillLens";
import type { StillLook } from "@/career/journey/trail/bake/still/StillLook";
import { StillGlow } from "@/career/journey/trail/bake/still/StillGlow";
import { StillShift } from "@/career/journey/trail/bake/still/StillShift";
import { TrailStillFraming } from "@/career/journey/trail/bake/still/TrailStillFraming";
import { TrailStillKind } from "@/career/journey/trail/bake/still/TrailStillKind";
import { trailTileViews } from "@/career/journey/trail/bake/still/trailTileViews";
import { wideStillShifts } from "@/career/journey/trail/bake/still/wideStillShifts";
import { TrailCameraRig } from "@/career/journey/trail/scene/TrailCameraRig";
import { TrailFarSplats } from "@/career/journey/trail/scene/TrailFarSplats";
import { TrailKitSplats } from "@/career/journey/trail/scene/TrailKitSplats";
import { TrailPixelPass } from "@/career/journey/trail/scene/TrailPixelPass";
import { TrailRegionSplats } from "@/career/journey/trail/scene/TrailRegionSplats";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { useTrailSplats } from "@/career/journey/trail/splat/useTrailSplats";
import { trailMoods } from "@/career/journey/trail/trailMoods";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";
import { TrailStopState } from "@/career/journey/trail/TrailStopState";

const SIGHT = 78;

type Props = {
  regionId: string;
  stopIndex: number;
  kind: TrailStillKind;
  theme: TrailSceneThemeEntry;
  look?: StillLook;
  shot?: StillShot;
};

export function TrailStill({ regionId, stopIndex, kind, theme, look, shot }: Props) {
  const layout = careerTrailLayout;
  const changeMood = shot?.changeMood;
  const moods = useMemo(() => {
    const plain = look
      ? Object.fromEntries(layout.regions.map(({ region }) => [region.id, look.mood]))
      : trailMoods[theme.value];
    return changeMood ? Object.fromEntries(Object.entries(plain).map(([id, mood]) => [id, changeMood(mood)])) : plain;
  }, [layout, theme, look, changeMood]);
  const isWide = kind === TrailStillKind.WIDE.value;
  const regionIds = useMemo(() => {
    const index = layout.regions.findIndex(({ region }) => region.id === regionId);
    return layout.regions.slice(isWide ? index : Math.max(0, index - 1), index + 2).map(({ region }) => region.id);
  }, [layout, regionId, isWide]);
  const hiddenIds = useMemo(() => {
    const index = layout.regions.findIndex(({ region }) => region.id === regionId);
    return [...regionIds, ...layout.regions.slice(0, index).map(({ region }) => region.id)];
  }, [layout, regionId, regionIds]);
  const loaded = useTrailSplats(regionIds);
  const { kit, far, regions } = useMemo(() => {
    const recolor = look?.recolor ?? ((cloud: SplatCloud) => cloud);
    return {
      kit: loaded.kit && recolor(loaded.kit),
      far: loaded.far && recolor(loaded.far),
      regions: Object.fromEntries(Object.entries(loaded.regions).map(([id, cloud]) => [id, recolor(cloud)])),
    };
  }, [loaded, look]);
  const clouds = useMemo(
    () =>
      isWide
        ? regions
        : Object.fromEntries(Object.entries(regions).map(([id, cloud]) => [id, { ...cloud, fade: undefined }])),
    [regions, isWide],
  );
  const states = useMemo(() => layout.stops.map(() => TrailStopState.LOCKED.value), [layout]);
  const instances = useMemo(
    () =>
      buildTrailKitInstances({ layout, states, placements: far?.placements ?? [], theme }).map((instance) =>
        look && instance.tint === theme.rimLocked ? { ...instance, tint: look.stopRim } : instance,
      ),
    [layout, states, far, theme, look],
  );
  const [motion] = useState(() => createTrailMotion({ start: stopIndex, target: stopIndex }));
  const stopElements = useRef(new Map<number, HTMLElement>());
  if (!kit || !far || Object.keys(regions).length < regionIds.length) {
    return null;
  }
  const stop = layout.stops[Math.round(stopIndex)]!;
  const shared = { theme: look?.lamp ?? theme, reducedMotion: true };
  return (
    <Canvas
      frameloop="demand"
      flat
      dpr={window.devicePixelRatio}
      gl={{ antialias: false, alpha: false }}
      camera={{ fov: 34, near: 1, far: SIGHT }}
      onCreated={() => {
        document.documentElement.dataset.ready = "";
      }}
    >
      <TrailCameraRig layout={layout} motion={motion} reducedMotion stopElements={stopElements} />
      {isWide ? <StillShift share={wideStillShifts[regionId] ?? 0} /> : null}
      {kind === TrailStillKind.TALL.value ? <TrailStillFraming stop={stop} /> : null}
      {kind === TrailStillKind.TILE.value ? (
        <StillLens origin={[0, stop.y, stop.z]} view={trailTileViews[regionId]!} />
      ) : null}
      <TrailFarSplats {...shared} cloud={far} moods={moods} detailedIds={hiddenIds} />
      {regionIds.map((id) => (
        <TrailRegionSplats key={id} {...shared} cloud={clouds[id]!} mood={moods[id]!} />
      ))}
      <TrailKitSplats {...shared} cloud={kit} instances={instances} mood={moods[regionId]!} />
      {look ? <StillGlow {...look.rim} /> : null}
      <TrailPixelPass
        theme={theme}
        reducedMotion
        layout={layout}
        motion={motion}
        moods={moods}
        mistFrom={Number.POSITIVE_INFINITY}
        hasPeak={!shot?.isSkyOnly}
      />
      {shot ? <StillCutter shot={shot} /> : null}
    </Canvas>
  );
}
