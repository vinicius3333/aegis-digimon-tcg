import { PerspectiveCamera, Vector3 } from "three";
import { getTrailCameraPose } from "@/career/journey/trail/getTrailCameraPose";
import { isTrailDocked } from "@/career/journey/trail/isTrailDocked";
import type { TrailLayout, TrailStop } from "@/career/journey/trail/TrailLayout";
import { trailStopShape } from "@/career/journey/trail/trailStopShape";

const DOCK_HEIGHT = 246;

type Params = { layout: TrailLayout; stop: TrailStop; selectedIndex: number; width: number; height: number };

export function isTrailStopCovered({ layout, stop, selectedIndex, width, height }: Params): boolean {
  if (stop.index >= selectedIndex || !isTrailDocked({ width, height })) {
    return false;
  }
  const { position, target, fieldOfView } = getTrailCameraPose({ layout, progress: selectedIndex, width, height });
  const camera = new PerspectiveCamera(fieldOfView, width / height);
  camera.position.set(...position);
  camera.lookAt(...target);
  camera.updateMatrixWorld();
  const foot = new Vector3(stop.x, stop.y + trailStopShape.pedestalHeight, stop.z).project(camera);
  return (0.5 - foot.y / 2) * height > height - DOCK_HEIGHT;
}
