import { useFrame } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";

type Props = { share: number };

export function StillShift({ share }: Props) {
  useFrame(({ camera, size: { width, height } }) => {
    (camera as PerspectiveCamera).setViewOffset(width, height, share * width, 0, width, height);
  });

  return null;
}
