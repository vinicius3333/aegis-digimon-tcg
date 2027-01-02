import { AdditiveBlending, DoubleSide, ShaderMaterial } from "three";
import { CARD_DIMENSIONS } from "@/design/webglCard/cardDimensions";

type Params = { scale: number };

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform float uLevel;
  uniform float uScale;
  uniform float uCardHeight;
  uniform float uCornerRadius;
  varying vec2 vUv;
  void main() {
    vec2 size = vec2(1.0, uCardHeight);
    vec2 inner = abs((vUv - 0.5) * size * uScale) - (size * 0.5 - uCornerRadius);
    float edge = length(max(inner, 0.0)) + min(max(inner.x, inner.y), 0.0) - uCornerRadius;
    float line = 1.0 - smoothstep(0.015, 0.06, abs(edge));
    gl_FragColor = vec4(vec3(1.6), line * uLevel);
  }
`;

export function buildCardFlashMaterial({ scale }: Params): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: {
      uLevel: { value: 0 },
      uScale: { value: scale },
      uCardHeight: { value: CARD_DIMENSIONS.height },
      uCornerRadius: { value: 3 / CARD_DIMENSIONS.widthMillimeters },
    },
  });
}
