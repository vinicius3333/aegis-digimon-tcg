import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Points, type PerspectiveCamera } from "three";
import { createMoteMaterial } from "@/career/journey/trail/scene/createMoteMaterial";
import { createSplatGeometry } from "@/career/journey/trail/scene/createSplatGeometry";
import { getSplatFade } from "@/career/journey/trail/scene/getSplatFade";
import { getSplatPixelScale } from "@/career/journey/trail/scene/getSplatPixelScale";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";

type Props = { cloud: SplatCloud; reducedMotion: boolean };

export function TrailMotes({ cloud, reducedMotion }: Props) {
  const points = useMemo(() => {
    const geometry = createSplatGeometry(cloud);
    const { first = 0, count = 0 } = cloud.groups.find(({ faces }) => !faces) ?? {};
    geometry.setDrawRange(first, count);
    const created = new Points(geometry, createMoteMaterial(cloud));
    created.frustumCulled = false;
    return created;
  }, [cloud]);

  useEffect(
    () => () => {
      points.geometry.dispose();
      points.material.uniforms.palette!.value.dispose();
      points.material.dispose();
    },
    [points],
  );

  useFrame(({ gl, camera, clock }) => {
    const { uniforms } = points.material;
    uniforms.time!.value = reducedMotion ? 0 : clock.elapsedTime;
    uniforms.pathFade!.value = getSplatFade({ cameraZ: camera.position.z, fade: cloud.fade });
    uniforms.pixelScale!.value = getSplatPixelScale({ gl, camera: camera as PerspectiveCamera });
  });

  return <primitive object={points} />;
}
