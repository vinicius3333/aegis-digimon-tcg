import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  Box3,
  Color,
  Frustum,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Sphere,
  Vector3,
  type RawShaderMaterial,
} from "three";
import type { TrailKitInstance } from "@/career/journey/trail/scene/buildTrailKitInstances";
import { applySplatTheme } from "@/career/journey/trail/scene/applySplatTheme";
import { createSplatMaterial } from "@/career/journey/trail/scene/createSplatMaterial";
import { readCameraFrustum } from "@/career/journey/trail/scene/readCameraFrustum";
import type { SplatLampLook } from "@/career/journey/trail/scene/SplatLampLook";
import type { SplatCloud, SplatGroup } from "@/career/journey/trail/splat/SplatCloud";
import type { TrailMood } from "@/career/journey/trail/TrailMood";

type Props = {
  cloud: SplatCloud;
  instances: readonly TrailKitInstance[];
  theme: SplatLampLook;
  mood: TrailMood;
  reducedMotion: boolean;
};

type GeometryParams = { cloud: SplatCloud; group: SplatGroup; room: number };

type Placed = {
  spot: readonly [number, number, number, number];
  tint: readonly [number, number, number, number];
  bounds: Sphere;
};

type Model = { shape: Mesh<InstancedBufferGeometry, RawShaderMaterial>; placed: readonly Placed[] };

type PlaceParams = { instance: TrailKitInstance; group: SplatGroup };

type DrawParams = { model: Model; frustum: Frustum };

function buildGeometry({ cloud, group, room }: GeometryParams): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  const from = group.first * 4;
  const to = from + group.count * 4;
  geometry.setAttribute("position", new BufferAttribute(cloud.place.subarray(from, to), 4));
  geometry.setAttribute("look", new BufferAttribute(cloud.look.subarray(from, to), 4));
  geometry.setAttribute("light", new BufferAttribute(cloud.light.subarray(from, to), 4));
  geometry.setAttribute("spot", new InstancedBufferAttribute(new Float32Array(room * 4), 4));
  geometry.setAttribute("tint", new InstancedBufferAttribute(new Float32Array(room * 4), 4));
  if (group.faces) {
    const { first, count } = group.faces;
    const faces = cloud.faces.slice(first * 3, (first + count) * 3).map((index) => index - group.first);
    geometry.setIndex(new BufferAttribute(faces, 1));
  }
  return geometry;
}

function placeInstance({ instance: { position, scale, tint }, group }: PlaceParams): Placed {
  const { r, g, b } = new Color(tint).convertLinearToSRGB();
  const bounds = new Box3(new Vector3(...group.low), new Vector3(...group.high)).getBoundingSphere(new Sphere());
  bounds.center.multiplyScalar(scale).add(new Vector3(...position));
  bounds.radius *= scale;
  return { spot: [...position, scale], tint: [r, g, b, 1], bounds };
}

function drawPlaced({ model: { shape, placed }, frustum }: DrawParams): void {
  const { spot, tint } = shape.geometry.attributes;
  const visible = placed.filter(({ bounds }) => frustum.intersectsSphere(bounds));
  visible.forEach((entry, index) => {
    spot!.array.set(entry.spot, index * 4);
    tint!.array.set(entry.tint, index * 4);
  });
  spot!.needsUpdate = true;
  tint!.needsUpdate = true;
  shape.geometry.instanceCount = visible.length;
  shape.visible = visible.length > 0;
}

export function TrailKitSplats({ cloud, instances, theme, mood, reducedMotion }: Props) {
  const material = useMemo(() => createSplatMaterial({ cloud, isInstanced: true }), [cloud]);
  const frustum = useMemo(() => new Frustum(), []);
  const models = useMemo(() => {
    return cloud.groups.flatMap((group): Model[] => {
      const own = instances.filter((instance) => instance.model === group.name);
      if (own.length === 0) {
        return [];
      }
      const geometry = buildGeometry({ cloud, group, room: own.length });
      const shape = new Mesh(geometry, material);
      shape.frustumCulled = false;
      return [{ shape, placed: own.map((instance) => placeInstance({ instance, group })) }];
    });
  }, [cloud, instances, material]);

  useEffect(() => applySplatTheme({ material, theme, mood }), [material, theme, mood]);
  useEffect(
    () => () => {
      for (const { shape } of models) {
        shape.geometry.dispose();
      }
    },
    [models],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ camera, clock }) => {
    readCameraFrustum({ camera, frustum });
    for (const model of models) {
      drawPlaced({ model, frustum });
    }
    material.uniforms.time!.value = reducedMotion ? 0 : clock.elapsedTime;
  });

  return (
    <>
      {models.map(({ shape }) => (
        <primitive key={shape.uuid} object={shape} />
      ))}
    </>
  );
}
