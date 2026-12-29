import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect } from "react";
import { PerspectiveCamera } from "three";
import type { SoloStageArea } from "@/packOpening/scene/SoloStageArea";

type Props = { area: SoloStageArea; isActive: boolean };

export function SoloStageView({ area, isActive }: Props) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const { left, top, width, height } = area;

  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) {
      return;
    }
    const fullWidth = (size.width * height) / size.height;
    camera.setViewOffset(fullWidth, height, (fullWidth - width) / 2 - left, -top, size.width, size.height);
    invalidate();
  }, [camera, size, left, top, width, height, invalidate]);

  useEffect(() => invalidate(), [isActive, invalidate]);

  useFrame(() => {
    if (isActive) {
      invalidate();
    }
  });

  return null;
}
