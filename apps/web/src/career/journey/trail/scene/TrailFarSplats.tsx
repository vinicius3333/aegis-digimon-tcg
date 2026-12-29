import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, Mesh, type PerspectiveCamera } from "three";
import { applySplatTheme } from "@/career/journey/trail/scene/applySplatTheme";
import { createSplatGeometry } from "@/career/journey/trail/scene/createSplatGeometry";
import { createSplatMaterial } from "@/career/journey/trail/scene/createSplatMaterial";
import { getSplatFade } from "@/career/journey/trail/scene/getSplatFade";
import type { SplatLampLook } from "@/career/journey/trail/scene/SplatLampLook";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import type { TrailMood } from "@/career/journey/trail/TrailMood";

const BEHIND = 19;
const FACE_POINTS = 3;

type Props = {
  cloud: SplatCloud;
  detailedIds: readonly string[];
  theme: SplatLampLook;
  moods: Readonly<Record<string, TrailMood>>;
  reducedMotion: boolean;
};

export function TrailFarSplats({ cloud, detailedIds, theme, moods, reducedMotion }: Props) {
  const materials = useMemo(() => cloud.groups.map(() => createSplatMaterial({ cloud })), [cloud]);
  const mesh = useMemo(() => {
    const geometry = createSplatGeometry(cloud);
    geometry.setIndex(new BufferAttribute(cloud.faces, 1));
    const created = new Mesh(geometry, materials);
    created.frustumCulled = false;
    return created;
  }, [cloud, materials]);

  useEffect(() => {
    cloud.groups.forEach(({ name }, index) => {
      applySplatTheme({ material: materials[index]!, theme, mood: moods[name]! });
    });
  }, [cloud, materials, theme, moods]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      for (const material of materials) {
        material.dispose();
      }
    },
    [mesh, materials],
  );

  useFrame(({ camera, clock }) => {
    const lens = camera as PerspectiveCamera;
    mesh.geometry.groups = cloud.groups.flatMap(({ name, faces, low, high }, index) => {
      const isInReach = low[2] < lens.position.z - BEHIND && high[2] > lens.position.z - lens.far;
      return faces && isInReach && !detailedIds.includes(name)
        ? [{ start: faces.first * FACE_POINTS, count: faces.count * FACE_POINTS, materialIndex: index }]
        : [];
    });
    mesh.visible = mesh.geometry.groups.length > 0;
    materials.forEach(({ uniforms }, index) => {
      uniforms.pathFade!.value = getSplatFade({ cameraZ: lens.position.z, fade: cloud.groups[index]!.fade });
      uniforms.time!.value = reducedMotion ? 0 : clock.elapsedTime;
    });
  });

  return <primitive object={mesh} />;
}
