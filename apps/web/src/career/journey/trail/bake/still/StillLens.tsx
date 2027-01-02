import { useFrame } from "@react-three/fiber";
import { Vector3, type PerspectiveCamera } from "three";
import type { StillView } from "@/career/journey/trail/bake/still/StillView";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";

const CLOSE_FADE_OFF = 60;
const CENTRE = [0.5, 0.5] as const;

type Props = { origin: TrailVector; view: StillView };

export function StillLens({ origin, view: { eye, aim, fieldOfView, at = CENTRE, far } }: Props) {
  useFrame(({ camera, size: { width, height } }) => {
    const lens = camera as PerspectiveCamera;
    const start = new Vector3(...origin);
    lens.fov = fieldOfView;
    lens.far = far ?? lens.far;
    lens.position.set(...eye).add(start);
    lens.lookAt(new Vector3(...aim).add(start));
    lens.setViewOffset(width, height, (0.5 - at[0]) * width, (0.5 - at[1]) * height, width, height);
    lens.projectionMatrix.multiplyScalar(CLOSE_FADE_OFF);
    lens.updateMatrixWorld();
  });

  return null;
}
