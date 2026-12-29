import { useMemo, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Vector3, type PerspectiveCamera } from "three";
import { getTrailCameraPose } from "@/career/journey/trail/getTrailCameraPose";
import { applyOverlayStyle } from "@/career/journey/trail/scene/applyOverlayStyle";
import { useAmbientFrames } from "@/career/journey/trail/scene/useAmbientFrames";
import { trailFog } from "@/career/journey/trail/trailFog";
import type { TrailLayout } from "@/career/journey/trail/TrailLayout";
import type { TrailMotion } from "@/career/journey/trail/TrailMotion";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";

const SETTLE_RATE = 6.5;
const SETTLED_GAP = 0.0015;
const STOP_WIDTH = 120;
const NEAR_FADE_START = 0.36;
const NEAR_FADE_REACH = 0.18;
const SIDE_PANEL = { maximumHeight: 500, shift: 165 } as const;
const PARKED = "translate3d(-300vw, 0, 0)";

type Props = {
  layout: TrailLayout;
  motion: TrailMotion;
  reducedMotion: boolean;
  stopElements: RefObject<Map<number, HTMLElement>>;
};

export function TrailCameraRig({ layout, motion, reducedMotion, stopElements }: Props) {
  const invalidate = useThree((state) => state.invalidate);
  const point = useMemo(() => new Vector3(), []);

  useAmbientFrames({ motion, reducedMotion });

  useFrame((state, rawDelta) => {
    const camera = state.camera as PerspectiveCamera;
    const { width, height } = state.size;
    const gap = motion.target - motion.current;
    const isMoving = Math.abs(gap) > SETTLED_GAP;
    const eased = motion.current + gap * (1 - Math.exp(-Math.min(rawDelta, 0.05) * SETTLE_RATE));
    motion.current = reducedMotion || !isMoving ? motion.target : eased;
    const pose = getTrailCameraPose({ layout, progress: motion.current, width, height });
    camera.position.set(...pose.position);
    camera.lookAt(...pose.target);
    const hasSidePanel = width > height && height <= SIDE_PANEL.maximumHeight;
    camera.fov = pose.fieldOfView;
    camera.setViewOffset(width, height, hasSidePanel ? SIDE_PANEL.shift : 0, 0, width, height);
    camera.updateMatrixWorld();

    for (const stop of layout.stops) {
      const element = stopElements.current?.get(stop.index);
      if (!element) {
        continue;
      }
      const scale = stop.foe.boss ? trailStopShape.bossScale : 1;
      const base = stop.y + trailStopShape.pedestalHeight * scale;
      point.set(stop.x, base, stop.z).applyMatrix4(camera.matrixWorldInverse);
      const depth = -point.z;
      point.applyMatrix4(camera.projectionMatrix);
      const centre = (point.x * 0.5 + 0.5) * width;
      const bottom = (0.5 - point.y * 0.5) * height;
      point.set(stop.x, base + trailStopShape.cardHeight * scale, stop.z).project(camera);
      const top = (0.5 - point.y * 0.5) * height;
      const cardWidth = (bottom - top) * trailStopShape.cardRatio;
      const fog = Math.min(1, Math.max(0, (depth - trailFog.near) / (trailFog.far - trailFog.near)));
      const near = Math.min(1, Math.max(0, (depth / pose.depth - NEAR_FADE_START) / NEAR_FADE_REACH));
      const opacity = Math.round(Math.min(near, 1 - fog * fog) * 20) / 20;
      const isOnStage = centre > -cardWidth && centre < width + cardWidth && top < height && bottom > 0;
      if (opacity <= 0 || cardWidth < 9 || !isOnStage) {
        element.dataset.parked = "";
        applyOverlayStyle({ element, transform: PARKED, opacity: "0", order: "0" });
        continue;
      }
      delete element.dataset.parked;
      applyOverlayStyle({
        element,
        transform: `translate3d(${Math.round(centre - cardWidth / 2)}px, ${Math.round(top)}px, 0) scale(${(cardWidth / STOP_WIDTH).toFixed(4)})`,
        opacity: String(opacity),
        order: String(Math.max(1, Math.round(2000 - depth * 10))),
      });
    }

    if (isMoving) {
      invalidate();
    }
  });

  return null;
}
