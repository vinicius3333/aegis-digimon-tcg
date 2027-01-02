import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, CylinderGeometry, DoubleSide, ShaderMaterial, type Mesh } from "three";
import { trailCardLayer } from "@/career/journey/trail/scene/trailCardLayer";
import { trailStateColors } from "@/career/journey/trail/trailStateColors";

const SECONDS = 1.9;
const HEIGHT = 3.1;
const RADIUS = 1.36;
const SIDES = 28;
const BEHIND_CARDS = -1;

const vertexShader = `
varying float rise;

void main() {
  rise = uv.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = `
uniform vec3 color;
uniform float phase;
varying float rise;

void main() {
  float wave = 1.0 - smoothstep(0.0, 0.16, abs(rise - phase * 1.2));
  float cover = (1.0 - rise) * (1.0 - rise) * 0.55 + wave * (1.0 - rise) * 0.6;
  gl_FragColor = vec4(mix(color, vec3(1.0), 0.25 + wave * 0.45), cover);
}
`;

type Props = { spot: Readonly<{ x: number; y: number; z: number; scale: number }>; reducedMotion: boolean };

export function TrailBeacon({ spot: { x, y, z, scale }, reducedMotion }: Props) {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(
    () => new CylinderGeometry(RADIUS * 1.12, RADIUS, HEIGHT, SIDES, 1, true).translate(0, HEIGHT / 2, 0),
    [],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: { color: { value: new Color(trailStateColors.current) }, phase: { value: 0 } },
      }),
    [],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => mesh.current?.layers.set(trailCardLayer), []);

  useFrame(({ clock }) => {
    material.uniforms.phase!.value = reducedMotion ? 0 : (clock.elapsedTime / SECONDS) % 1;
  });

  return (
    <mesh
      ref={mesh}
      geometry={geometry}
      material={material}
      position={[x, y, z]}
      scale={scale}
      renderOrder={BEHIND_CARDS}
      frustumCulled={false}
    />
  );
}
