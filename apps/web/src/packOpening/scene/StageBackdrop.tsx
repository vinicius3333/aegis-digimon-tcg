import { useEffect, useMemo } from "react";
import { ShaderMaterial } from "three";

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float uHorizon;
  varying vec2 vUv;
  float grain(vec2 point) {
    return fract(sin(dot(point, vec2(12.9898, 78.233))) * 43758.5453);
  }
  void main() {
    vec2 point = (vUv - 0.5) * vec2(40.0, 24.0);
    float halo = exp(-dot(point * vec2(0.6, 1.0), point) * 0.03);
    float core = exp(-dot(point * vec2(0.8, 1.0), point) * 0.12);
    float horizon = exp(-pow((point.y - 0.6) * 0.75, 2.0)) * exp(-point.x * point.x * 0.008);
    vec3 color = vec3(0.0018, 0.003, 0.0085);
    color += vec3(0.016, 0.03, 0.125) * halo;
    color += vec3(0.045, 0.075, 0.23) * core;
    color += vec3(0.05, 0.028, 0.13) * horizon * uHorizon;
    color += (grain(gl_FragCoord.xy) - 0.5) * 0.004;
    gl_FragColor = vec4(color, 1.0);
  }
`;

type Props = { hasHorizon: boolean };

export function StageBackdrop({ hasHorizon }: Props) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        depthWrite: false,
        uniforms: { uHorizon: { value: hasHorizon ? 1 : 0 } },
      }),
    [hasHorizon],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh position={[0, 1.6, -9]} renderOrder={-1} material={material}>
      <planeGeometry args={[40, 24]} />
    </mesh>
  );
}
