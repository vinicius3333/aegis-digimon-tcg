import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { BufferAttribute, Frustum, Mesh } from "three";
import { applySplatTheme } from "@/career/journey/trail/scene/applySplatTheme";
import { createSplatGeometry } from "@/career/journey/trail/scene/createSplatGeometry";
import { createSplatMaterial } from "@/career/journey/trail/scene/createSplatMaterial";
import { getSplatFade } from "@/career/journey/trail/scene/getSplatFade";
import { getVisibleSplatRanges } from "@/career/journey/trail/scene/getVisibleSplatRanges";
import { poseSplatBones } from "@/career/journey/trail/scene/poseSplatBones";
import { readCameraFrustum } from "@/career/journey/trail/scene/readCameraFrustum";
import type { SplatLampLook } from "@/career/journey/trail/scene/SplatLampLook";
import type { SplatCloud, SplatGroup } from "@/career/journey/trail/splat/SplatCloud";
import type { TrailMood } from "@/career/journey/trail/TrailMood";

const FACE_POINTS = 3;

type Props = {
  cloud: SplatCloud;
  groups?: readonly SplatGroup[];
  theme: SplatLampLook;
  mood: TrailMood;
  reducedMotion: boolean;
};

export function TrailRegionMesh({ cloud, groups = cloud.groups, theme, mood, reducedMotion }: Props) {
  const material = useMemo(() => createSplatMaterial({ cloud }), [cloud]);
  const mesh = useMemo(() => {
    const geometry = createSplatGeometry(cloud);
    geometry.setIndex(new BufferAttribute(cloud.faces, 1));
    const created = new Mesh(geometry, [material]);
    created.frustumCulled = false;
    return created;
  }, [cloud, material]);
  const frustum = useMemo(() => new Frustum(), []);

  useEffect(() => applySplatTheme({ material, theme, mood }), [material, theme, mood]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      material.dispose();
    },
    [mesh, material],
  );

  const ranges = useMemo(
    () => groups.flatMap((group) => (group.faces ? [{ ...group, ...group.faces }] : [])),
    [groups],
  );

  useFrame(({ camera, clock }) => {
    const time = reducedMotion ? 0 : clock.elapsedTime;
    mesh.geometry.groups = getVisibleSplatRanges({
      groups: ranges,
      frustum: readCameraFrustum({ camera, frustum }),
    }).map(({ first, count }) => ({ start: first * FACE_POINTS, count: count * FACE_POINTS, materialIndex: 0 }));
    material.uniforms.time!.value = time;
    material.uniforms.pathFade!.value = getSplatFade({ cameraZ: camera.position.z, fade: cloud.fade });
    poseSplatBones({ motions: cloud.motions, time, bones: material.uniforms.bones!.value });
  });

  return <primitive object={mesh} />;
}
