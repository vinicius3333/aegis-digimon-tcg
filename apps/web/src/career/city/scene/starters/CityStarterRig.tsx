import { useMemo, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import type { CityInset } from "@/career/city/scene/CityInset";
import { placeElementOver } from "@/career/city/scene/placeElementOver";
import { poseCityCamera } from "@/career/city/scene/poseCityCamera";
import type { CityStarter } from "@/career/city/scene/starters/CityStarter";
import { getCityStarterCorners } from "@/career/city/scene/starters/getCityStarterCorners";
import { getCityStarterInset } from "@/career/city/scene/starters/getCityStarterInset";
import { getCityStarterPose } from "@/career/city/scene/starters/getCityStarterPose";
import { getCityStarterTurn } from "@/career/city/scene/starters/getCityStarterTurn";
import { useAmbientFrames } from "@/career/journey/trail/scene/useAmbientFrames";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";

type Props = {
  starters: readonly CityStarter[];
  focusedIndex: number;
  motion: TrailMotion;
  inset?: CityInset;
  reducedMotion: boolean;
  standElements: RefObject<Map<string, HTMLElement>>;
};

export function CityStarterRig({ starters, focusedIndex, motion, inset, reducedMotion, standElements }: Props) {
  const marks = useMemo(
    () =>
      starters.map(({ id }, index) => ({
        id,
        corners: getCityStarterCorners(getCityStarterTurn({ index, focusedIndex })),
      })),
    [starters, focusedIndex],
  );
  useAmbientFrames({ motion, reducedMotion });

  useFrame((state) => {
    const camera = state.camera as PerspectiveCamera;
    const { width, height } = state.size;
    const pose = getCityStarterPose({ width, height, inset: inset ?? getCityStarterInset({ height }) });
    poseCityCamera({ camera, pose, width, height });
    for (const { id, corners } of marks) {
      const element = standElements.current?.get(id);
      if (element) {
        placeElementOver({ element, corners, camera, width, height });
      }
    }
  });

  return null;
}
