import { useCallback, useMemo } from "react";
import type { PerspectiveCamera } from "three";
import { getTrailPoint } from "@/career/journey/trail/getTrailPoint";
import { getTrailRegionBlend } from "@/career/journey/trail/getTrailRegionBlend";
import { PixelPass } from "@/career/journey/trail/scene/PixelPass";
import type { PixelView } from "@/career/journey/trail/scene/PixelView";
import type { TrailLayout } from "@/career/journey/trail/TrailLayout";
import type { TrailMood } from "@/career/journey/trail/TrailMood";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";

const PEAK_HIDE_STOPS = 9;
const SKY_AHEAD = 28;

type Props = {
  layout: TrailLayout;
  motion: TrailMotion;
  theme: TrailSceneThemeEntry;
  moods: Readonly<Record<string, TrailMood>>;
  mistFrom: number;
  hasPeak?: boolean;
  reducedMotion: boolean;
};

function getGroundHeight(distance: number): number {
  return getTrailPoint({ distance }).y;
}

export function TrailPixelPass({ layout, motion, moods, hasPeak = true, ...pass }: Props) {
  const regionMoods = useMemo(() => layout.regions.map(({ region }) => moods[region.id]!), [layout, moods]);
  const mistSpan = layout.regions.find(({ region }) => moods[region.id]!.isFoggy);
  const readView = useCallback(
    (camera: PerspectiveCamera): PixelView => {
      const last = layout.stops.length - 1;
      const fade = Math.min(1, Math.max(0, (last - PEAK_HIDE_STOPS - motion.current) / 3));
      return {
        blend: getTrailRegionBlend({ layout, distance: SKY_AHEAD - camera.position.z }),
        focus: 0,
        peak: hasPeak ? (0.08 + (motion.current / last) * 0.1) * fade : 0,
        getGroundHeight,
      };
    },
    [layout, motion, hasPeak],
  );
  return <PixelPass {...pass} readView={readView} moods={regionMoods} mistSpan={mistSpan} />;
}
