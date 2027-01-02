import { Frustum, Matrix4, type Camera } from "three";

const matrix = new Matrix4();

type Params = { camera: Camera; frustum: Frustum };

export function readCameraFrustum({ camera, frustum }: Params): Frustum {
  return frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
}
