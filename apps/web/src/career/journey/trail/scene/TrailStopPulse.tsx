import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import type { Group } from "three";

const SECONDS = 3.2;
const GROWTH = 0.1;

type Props = { spot: { x: number; y: number; z: number }; isPulsing: boolean; children: ReactNode };

export function TrailStopPulse({ spot: { x, y, z }, isPulsing, children }: Props) {
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    const beat = isPulsing ? (1 - Math.cos((clock.elapsedTime / SECONDS) * Math.PI * 2)) / 2 : 0;
    group.current?.scale.setScalar(1 + beat * GROWTH);
  });

  return (
    <group ref={group} position={[x, y, z]}>
      <group position={[-x, -y, -z]}>{children}</group>
    </group>
  );
}
