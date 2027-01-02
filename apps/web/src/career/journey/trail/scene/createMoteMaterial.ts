import { DataTexture, GLSL3, RawShaderMaterial, Vector3 } from "three";
import { getFadingBones } from "@/career/journey/trail/scene/getFadingBones";
import type { SplatCloud } from "@/career/journey/trail/splat/SplatCloud";
import { SplatKind } from "@/career/journey/trail/splat/SplatKind";
import { splatPacking } from "@/career/journey/trail/splat/splatPacking";

const PALETTE_WIDTH = 256;

const vertexShader = `
precision highp float;
precision highp int;
precision highp sampler2D;
in vec4 position;
in vec4 look;
in vec4 light;
uniform mat4 projectionMatrix;
uniform mat4 viewMatrix;
uniform sampler2D palette;
uniform vec3 origin;
uniform float positionStep;
uniform float pixelScale;
uniform float time;
uniform float pathFade;
uniform int fadingBones;
flat out vec3 moteColor;
flat out float moteFade;

float getRandom(uint seed) {
  uint mixed = seed * 2654435769u;
  mixed ^= mixed >> 15u;
  mixed *= 2246822519u;
  mixed ^= mixed >> 13u;
  return float(mixed & 65535u) / 65535.0;
}

void main() {
  int packedKind = int(look.w + 0.5);
  int kind = packedKind / ${splatPacking.kindStride};
  int bone = packedKind % ${splatPacking.kindStride};
  float random = getRandom(uint(gl_VertexID));
  float size = light.w * ${splatPacking.sizeStep};
  float swayByte = floor(position.w / 256.0);
  float swayRoot = swayByte / 255.0;
  float sway = swayRoot * swayRoot * ${splatPacking.swayReach.toFixed(1)};
  float phase = (position.w - swayByte * 256.0) / 255.0 * 6.2831853;
  vec3 place = origin + position.xyz * positionStep;

  if (kind == ${SplatKind.WANDER.value}) {
    place += sway * vec3(
      sin(time * 0.31 + phase * 3.0),
      0.6 * sin(time * 0.43 + phase * 5.0),
      cos(time * 0.27 + phase * 2.0)
    );
    size *= step(-0.35, sin(time * 1.1 + phase * 7.0));
  } else if (kind == ${SplatKind.RISE.value}) {
    float climb = fract(time * (0.16 + 0.14 * random) + phase / 6.2831853);
    place.y += climb * sway;
    place.x += climb * 0.5 * sin(time * 0.6 + phase * 3.0);
    size *= 1.15 - climb;
  } else {
    float drop = fract(time * (0.05 + 0.04 * random) + phase / 6.2831853);
    place.y -= drop * sway;
    place.x += sin(time * 0.5 + phase * 5.0) * 0.4 + drop * 0.8;
  }

  float flicker = 0.93 + 0.07 * sin(time * 1.5 + place.x * 1.7) * sin(time * 1.1 + place.z * 1.3);
  moteColor = min(texelFetch(palette, ivec2(int(look.z + 0.5), 0), 0).rgb * (0.9 + flicker * 0.14), 1.0);
  moteFade = ((fadingBones >> bone) & 1) == 1 ? pathFade : 0.0;
  gl_Position = size <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(place, 1.0);
  gl_PointSize = max(1.0, size * pixelScale / gl_Position.w);
}
`;

const fragmentShader = `
precision highp float;
flat in vec3 moteColor;
flat in float moteFade;
out vec4 fragColor;

void main() {
  vec2 across = gl_PointCoord * 2.0 - 1.0;
  if (dot(across, across) > 0.5 || moteFade >= 0.5) {
    discard;
  }
  fragColor = vec4(moteColor, 1.0);
}
`;

function buildPalette(colors: readonly number[]): DataTexture {
  const data = new Uint8Array(PALETTE_WIDTH * 4);
  colors.forEach((color, index) => {
    data.set([(color >> 16) & 255, (color >> 8) & 255, color & 255, 255], index * 4);
  });
  const texture = new DataTexture(data, PALETTE_WIDTH, 1);
  texture.needsUpdate = true;
  return texture;
}

export function createMoteMaterial(cloud: SplatCloud): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    uniforms: {
      palette: { value: buildPalette(cloud.palette) },
      origin: { value: new Vector3(...cloud.origin) },
      positionStep: { value: cloud.step },
      pixelScale: { value: 1 },
      time: { value: 0 },
      pathFade: { value: 0 },
      fadingBones: { value: getFadingBones(cloud.fade) },
    },
  });
}
