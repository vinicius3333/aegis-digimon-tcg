import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { stagePace } from "@/packOpening/scene/stagePace";

type Props = { isMoving: boolean };

export function StagePaceWatch({ isMoving }: Props) {
  const wasMoving = useRef(false);

  useFrame((_, frameSeconds) => {
    if (isMoving && wasMoving.current) {
      stagePace.record(frameSeconds);
    }
    wasMoving.current = isMoving;
  });

  return null;
}
