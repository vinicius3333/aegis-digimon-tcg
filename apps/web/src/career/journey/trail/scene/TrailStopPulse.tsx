import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import type { Group } from "three";

const SECONDS = 1.9;
const HOP_SHARE = 0.36;
const HOP_HEIGHT = 0.42;
const GROWTH = 0.06;

type Props = { spot: { x: number; y: number; z: number }; isPulsing: boolean; children: ReactNode };

export function TrailStopPulse({ spot: { x, y, z }, isPulsing, children }: Props) {
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    const share = (clock.elapsedTime / SECONDS) % 1;
    const beat = isPulsing && share < HOP_SHARE ? Math.sin((share / HOP_SHARE) * Math.PI) : 0;
    group.current?.position.set(x, y + beat * HOP_HEIGHT, z);
    group.current?.scale.setScalar(1 + beat * GROWTH);
  });

  return (
    <group ref={group} position={[x, y, z]}>
      <group position={[-x, -y, -z]}>{children}</group>
    </group>
  );
}
