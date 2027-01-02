import type { PerspectiveCamera } from "three";
import type { CityCameraPose } from "@/career/city/scene/getCityCameraPose";

type Params = { camera: PerspectiveCamera; pose: CityCameraPose; width: number; height: number };

export function poseCityCamera({ camera, pose, width, height }: Params): void {
  camera.position.set(...pose.position);
  camera.rotation.set(-pose.pitch, 0, 0);
  camera.fov = pose.fieldOfView;
  camera.setViewOffset(width, height, pose.offset[0], pose.offset[1], width, height);
  camera.updateMatrixWorld();
}
