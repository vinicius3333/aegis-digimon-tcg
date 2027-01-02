import { MathUtils, type PerspectiveCamera, type WebGLRenderer } from "three";
import { getPixelCell } from "@/career/journey/trail/scene/getPixelCell";

type Params = { gl: WebGLRenderer; camera: PerspectiveCamera };

export function getSplatPixelScale({ gl: { domElement }, camera }: Params): number {
  return domElement.height / getPixelCell(domElement) / (2 * Math.tan(MathUtils.degToRad(camera.fov) / 2));
}
