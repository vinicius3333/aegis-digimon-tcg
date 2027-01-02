import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { cityStandShape } from "@/career/city/places/cityStandShape";
import type { CityResident } from "@/career/city/residents/CityResident";
import { getResidentPose } from "@/career/city/residents/getResidentPose";
import type { TrailVector } from "@/career/journey/trail/TrailCameraPose";
import { NamedStandee } from "@/career/standee/NamedStandee";

type Props = {
  resident: CityResident;
  spot: TrailVector;
  phase: number;
  cheers: number;
  light: number;
  night: TrailVector;
  reducedMotion: boolean;
};

export function CityResidentStandee({ resident, spot: [x, y, z], phase, cheers, light, night, reducedMotion }: Props) {
  const group = useRef<Group>(null);
  const cheer = useRef<{ count: number; at?: number }>({ count: 0 });

  useFrame(({ clock, invalidate }) => {
    if (!group.current || reducedMotion) {
      return;
    }
    const time = clock.elapsedTime;
    if (cheer.current.count !== cheers) {
      cheer.current = { count: cheers, at: cheers > 0 ? time : cheer.current.at };
    }
    const { lift, tilt } = getResidentPose({ time, phase, cheeredAt: cheer.current.at });
    group.current.position.y = y + lift;
    group.current.rotation.z = tilt;
    if (lift > 0) {
      invalidate();
    }
  });

  return (
    <group ref={group} position={[x, y, z]}>
      <group position={[-x, -y, -z]}>
        <NamedStandee
          {...cityStandShape}
          name={resident.name}
          spot={{ x, y, z, scale: 1 }}
          isSelected
          isClear
          light={light}
          night={night}
          reducedMotion={reducedMotion}
        />
      </group>
    </group>
  );
}
