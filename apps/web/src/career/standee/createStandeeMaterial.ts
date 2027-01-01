import { DoubleSide, ShaderMaterial, Vector3, Vector4, type Texture } from "three";
import { trailFog } from "@/career/journey/trail/trailFog";
import { standeePart } from "@/career/standee/standeePart";

const CLEAR_SIGHT = [0, 1, 1e5, 1e5 + 1] as const;
const TRAIL_SIGHT = [12, 17, trailFog.near, trailFog.far] as const;

const vertexShader = `
attribute float part;
uniform float lift;
varying vec2 spot;
varying float piece;
varying vec3 facing;
varying vec3 toEye;
varying float away;

void main() {
  spot = uv;
  piece = part;
  facing = normalize(mat3(modelMatrix) * normal);
  vec3 raised = position + vec3(0.0, lift * step(0.5, part), 0.0);
  vec4 world = modelMatrix * vec4(raised, 1.0);
  toEye = normalize(cameraPosition - world.xyz);
  vec4 seen = viewMatrix * world;
  away = -seen.z;
  gl_Position = projectionMatrix * seen;
}
`;

const fragmentShader = `
uniform sampler2D map;
uniform vec3 tone;
uniform float light;
uniform float lift;
uniform vec4 sight;
uniform float showcase;
uniform float faded;
varying vec2 spot;
varying float piece;
varying vec3 facing;
varying vec3 toEye;
varying float away;

vec4 getShadow() {
  float reach = length(spot * 2.0 - 1.0);
  float spread = min(1.0, lift * 12.0);
  float cover = (1.0 - smoothstep(0.52 - spread * 0.2, 1.0, reach)) * (0.46 - spread * 0.16);
  return vec4(vec3(0.04, 0.06, 0.13), cover * mix(1.0, 1.9, showcase));
}

vec4 getBase() {
  float glance = 1.0 - abs(dot(normalize(facing.xz), normalize(toEye.xz)));
  float lip = max(smoothstep(0.78, 0.96, spot.y), 0.55 * (1.0 - smoothstep(0.04, 0.2, spot.y)));
  float streak = smoothstep(0.5, 0.75, sin(facing.x * 9.0 + 1.0)) * 0.3;
  vec3 color = mix(vec3(0.62, 0.77, 0.86), vec3(1.0), clamp(lip + streak + glance * 0.4, 0.0, 1.0));
  return vec4(color * tone, gl_FrontFacing ? clamp(0.3 + lip * 0.55 + glance * 0.35 + streak, 0.0, 0.95) : 0.16);
}

vec4 getLid() {
  vec2 at = spot * 2.0 - 1.0;
  float reach = length(at);
  float soft = max(fwidth(reach), 0.001);
  float ring = smoothstep(0.9, 0.94, reach);
  float bevel = smoothstep(0.8, 0.84, reach) * (1.0 - smoothstep(0.86, 0.9, reach));
  vec2 gap = abs(at) - vec2(0.72, 0.13);
  float slot = 1.0 - smoothstep(-0.012, 0.012, max(gap.x, gap.y));
  float across = (at.x - at.y) * 0.7;
  float shine = smoothstep(0.1, 0.5, across) * (1.0 - smoothstep(0.5, 0.9, across));
  vec3 color = mix(vec3(0.9, 0.97, 1.0), vec3(0.3, 0.42, 0.52), max(slot, bevel * 0.7));
  float cover = max(mix(0.2 + ring * 0.7 + shine * 0.22, 0.55, slot), bevel * 0.3);
  return vec4(color * tone, cover * (1.0 - smoothstep(1.0 - soft, 1.0, reach)));
}

vec4 getEdge() {
  float up = facing.y * 0.5 + 0.5;
  float glance = 1.0 - abs(dot(facing, toEye));
  vec3 color = mix(vec3(0.5, 0.64, 0.74), vec3(1.0), smoothstep(0.25, 0.95, up * 0.75 + glance * 0.25));
  float gleam = smoothstep(0.12, 0.2, spot.x) * (1.0 - smoothstep(0.42, 0.5, spot.x)) * smoothstep(0.6, 0.75, up);
  vec3 glass = mix(mix(vec3(0.36, 0.55, 0.68), vec3(0.72, 0.86, 0.94), up), vec3(1.0), gleam);
  float cover = gl_FrontFacing ? mix(0.6, 0.95, mix(up, 1.0, showcase)) : 0.28;
  return vec4(mix(color, glass, showcase) * tone, cover);
}

vec4 getFace() {
  vec4 ink = texture2D(map, spot);
  float slide = spot.x * 0.8 + spot.y - 0.95 - facing.x * 1.1;
  float shine = smoothstep(0.0, 0.1, slide) * (1.0 - smoothstep(0.24, 0.3, slide));
  shine += 0.6 * smoothstep(0.35, 0.37, slide) * (1.0 - smoothstep(0.4, 0.43, slide));
  vec3 color = mix(ink.rgb / max(ink.a, 0.004) * light, tone, shine * 0.15);
  color = mix(color, vec3(dot(color, vec3(0.3, 0.59, 0.11))) * 0.86, faded);
  return vec4(color, ink.a);
}

void main() {
  vec4 drawn;
  if (piece < ${standeePart.shadow}.5) {
    drawn = getShadow();
  } else if (piece < ${standeePart.base}.5) {
    drawn = getBase();
  } else if (piece < ${standeePart.lid}.5) {
    drawn = getLid();
  } else if (piece < ${standeePart.edge}.5) {
    drawn = getEdge();
  } else {
    drawn = getFace();
  }
  float cover = drawn.a * smoothstep(sight.x, sight.y, away) * (1.0 - smoothstep(sight.z, sight.w, away));
  if (cover < 0.004) {
    discard;
  }
  gl_FragColor = vec4(drawn.rgb * cover, cover);
}
`;

type Params = { map: Texture; isClear: boolean; isShowcase?: boolean };

export function createStandeeMaterial({ map, isClear, isShowcase = false }: Params): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
    uniforms: {
      map: { value: map },
      tone: { value: new Vector3(1, 1, 1) },
      light: { value: 1 },
      lift: { value: 0 },
      faded: { value: 0 },
      showcase: { value: isShowcase ? 1 : 0 },
      sight: { value: new Vector4(...(isClear ? CLEAR_SIGHT : TRAIL_SIGHT)) },
    },
  });
}
