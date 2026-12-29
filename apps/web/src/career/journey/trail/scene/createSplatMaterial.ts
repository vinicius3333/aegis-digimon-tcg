import { GLSL3, Matrix4, RawShaderMaterial, Vector3 } from "three";
import { getFadingBones } from "@/career/journey/trail/scene/getFadingBones";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { splatLight } from "@/career/journey/trail/splat/splatLight";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";

const CLOSE = { clearAt: 17, solidAt: 19.5 } as const;
const LONGEST_FACE = 4;
const SOFTNESS = 0.035;
const BONE_COUNT = splatPacking.boneCount;
const MOST_TREE_SWAY = 0.1;
const FLAG_LIFT = 1.4;
const FLAG_SPEED = (Math.PI * 2) / 6;

const vertexShader = `
precision highp float;
precision highp int;
in vec4 position;
in vec4 look;
in vec4 light;
#ifdef IS_INSTANCED
in vec4 spot;
in vec4 tint;
#endif
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform vec3 cameraPosition;
uniform mat4 bones[${BONE_COUNT}];
uniform vec3 origin;
uniform float positionStep;
uniform float time;
uniform float pathFade;
uniform int fadingBones;
uniform vec3 sun;
out vec3 splatColor;
out vec3 splatNormal;
out vec3 splatLight;
out float splatFlicker;
out float splatFade;
flat out float isLit;

vec3 getNormal(vec2 folded) {
  vec2 across = folded / 255.0 * 2.0 - 1.0;
  vec3 normal = vec3(across.x, 1.0 - abs(across.x) - abs(across.y), across.y);
  if (normal.y < 0.0) {
    normal.xz = (1.0 - abs(normal.zx)) * vec2(normal.x >= 0.0 ? 1.0 : -1.0, normal.z >= 0.0 ? 1.0 : -1.0);
  }
  return normalize(normal);
}

void main() {
  int packedKind = int(look.w + 0.5);
  int kind = packedKind / ${splatPacking.kindStride};
  int bone = packedKind % ${splatPacking.kindStride};
  vec3 normal = getNormal(look.xy);
  int packedColor = int(look.z + 0.5) * 256 + int(light.w + 0.5);
  vec3 base = vec3(float(packedColor >> 11) / 31.0, float((packedColor >> 5) & 63) / 63.0, float(packedColor & 31) / 31.0);
  float swayByte = floor(position.w / 256.0);
  float swayRoot = swayByte / 255.0;
  float sway = swayRoot * swayRoot * ${splatPacking.swayReach.toFixed(1)};
  float phase = (position.w - swayByte * 256.0) / 255.0 * 6.2831853;
  vec3 place = origin + position.xyz * positionStep;
  float worldPhase = phase;
#ifdef IS_INSTANCED
  worldPhase += spot.x * 1.7 + spot.z * 0.9;
#endif

  place.x += sway * sin(worldPhase + place.y * 1.1);
  place.z += sway * 0.7 * cos(worldPhase * 1.7 + place.y * 0.9);
  float flagLift = max(0.0, sway - ${MOST_TREE_SWAY.toFixed(1)}) * ${FLAG_LIFT.toFixed(1)};
  place.y += flagLift * (sin(time * ${FLAG_SPEED.toFixed(3)} - worldPhase) + sin(worldPhase));
  place = (bones[bone] * vec4(place, 1.0)).xyz;
  normal = mat3(bones[bone]) * normal;
#ifdef IS_INSTANCED
  place = place * spot.w + spot.xyz;
  if (kind == ${SplatKind.TINT.value}) {
    base = tint.rgb;
  }
#endif

  float flicker = 0.93 + 0.07 * sin(time * 1.5 + place.x * 1.7) * sin(time * 1.1 + place.z * 1.3);
  if (kind == ${SplatKind.LIT.value}) {
    splatColor = base;
  } else if (kind == ${SplatKind.TINT.value}) {
    float fold = swayByte > 0.0 ? sin(position.x * positionStep * 6.0 - time * ${FLAG_SPEED.toFixed(3)} + worldPhase) : 1.0;
    float tone = fold > 0.72 ? 1.12 : (fold < -0.35 ? 0.72 : 0.92);
    splatColor = light.x / 255.0 * (0.43 + 0.13 * normal.y) + max(dot(normal, sun), 0.0) * light.y / 255.0 * 0.36 < 0.5 ? base * 0.74 : min(base * (swayByte > 0.0 ? tone : 1.0), 1.0);
  } else if (kind == ${SplatKind.BLINK.value}) {
    splatColor = base * (0.45 + 0.55 * smoothstep(-0.2, 0.5, cos(time * 1.5 + phase)));
  } else {
    splatColor = min(base * (0.9 + flicker * 0.14), 1.0);
  }

  gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
  float closeness = 1.0 - smoothstep(${CLOSE.clearAt.toFixed(1)}, ${CLOSE.solidAt.toFixed(1)}, gl_Position.w);
  float boneFade = ((fadingBones >> bone) & 1) == 1 ? pathFade : 0.0;
  splatFade = max(closeness, boneFade);
  if (boneFade >= 1.0 || gl_Position.w < ${(CLOSE.clearAt - LONGEST_FACE).toFixed(1)}) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
  splatNormal = normal;
  splatLight = light.xyz / 255.0;
  splatFlicker = flicker;
  isLit = kind == ${SplatKind.LIT.value} ? 1.0 : 0.0;
}
`;

const fragmentShader = `
precision highp float;
precision highp int;
uniform vec3 sun;
uniform vec3 shade;
uniform vec3 night;
uniform vec3 lampLight;
uniform float lampStrength;

float getStep(float edge, float value) {
  return smoothstep(edge - ${SOFTNESS}, edge + ${SOFTNESS}, value);
}

vec3 getBand(vec3 base, float value) {
  vec3 color = base * shade * 0.46;
  color = mix(color, base * mix(shade, vec3(1.0), 0.25) * 0.66, getStep(0.17, value));
  color = mix(color, base * mix(shade, vec3(1.0), 0.58) * 0.84, getStep(0.33, value));
  color = mix(color, base, getStep(0.51, value));
  return mix(color, min(base * 1.16 + vec3(0.07, 0.06, 0.02), 1.0), getStep(0.88, value));
}

float getLampBand(float value) {
  return getStep(0.09, value) * 0.34 + getStep(0.24, value) * 0.34 + getStep(0.46, value) * 0.32;
}

vec3 getLitColor(vec3 base, vec3 normal, vec3 light, float flicker) {
  float sunlight = max(dot(normal, sun), 0.0) * light.y;
  float value = light.x * (0.43 + 0.13 * normal.y) + sunlight * 0.36;
  float lamp = getLampBand(light.z * flicker);
  return mix(getBand(base, value) * night, base * lampLight * 1.06 + lampLight * 0.06, lamp * lampStrength);
}
in vec3 splatColor;
in vec3 splatNormal;
in vec3 splatLight;
in float splatFlicker;
in float splatFade;
flat in float isLit;
out vec4 fragColor;
const int bayerCells[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);

void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) & 3;
  if ((float(bayerCells[at.y * 4 + at.x]) + 0.5) / 16.0 < splatFade) {
    discard;
  }
  vec3 color = isLit > 0.5
    ? getLitColor(splatColor, normalize(splatNormal), splatLight, splatFlicker)
    : splatColor;
  fragColor = vec4(color, 1.0);
}
`;

type Params = { cloud: SplatCloud; isInstanced?: boolean };

export function createSplatMaterial({ cloud, isInstanced = false }: Params): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    defines: isInstanced ? { IS_INSTANCED: "" } : {},
    uniforms: {
      bones: { value: Array.from({ length: BONE_COUNT }, () => new Matrix4()) },
      origin: { value: new Vector3(...cloud.origin) },
      positionStep: { value: cloud.step },
      time: { value: 0 },
      sun: { value: new Vector3(...splatLight).normalize() },
      shade: { value: new Vector3(1, 1, 1) },
      night: { value: new Vector3(1, 1, 1) },
      lampLight: { value: new Vector3(1, 1, 1) },
      lampStrength: { value: 0 },
      pathFade: { value: 0 },
      fadingBones: { value: getFadingBones(cloud.fade) },
    },
  });
}
