import { AlwaysDepth, Color, GLSL3, Matrix4, RawShaderMaterial, Vector2 } from "three";

const vertexShader = `
precision highp float;
in vec3 position;

void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const fragmentShader = `
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D colorMap;
uniform sampler2D depthMap;
uniform vec2 lowSize;
uniform float cell;
uniform float skyDot;
uniform float nearPlane;
uniform float farPlane;
uniform mat4 unproject;
uniform vec2 fog;
uniform float focus;
uniform float time;
uniform float mistFrom;
uniform vec2 mistSpan;
uniform vec3 topColor;
uniform vec3 horizonColor;
uniform vec3 peakColor;
uniform vec3 snowColor;
uniform vec3 cloudColor;
uniform vec3 mistColor;
uniform float mistStrength;
uniform float cloudAmount;
uniform float starAmount;
uniform float aurora;
uniform float flash;
uniform float horizon;
uniform float peak;
uniform vec3 dataColor;
uniform float dataAmount;
uniform float gridAmount;
out vec4 fragColor;


float getHash(vec2 at) {
  vec3 mixed = fract(vec3(at.xyx) * 0.1031);
  mixed += dot(mixed, mixed.yzx + 33.33);
  return fract((mixed.x + mixed.y) * mixed.z);
}

float getNoise(vec2 at) {
  vec2 corner = floor(at);
  vec2 blend = fract(at);
  blend = blend * blend * (3.0 - 2.0 * blend);
  return mix(
    mix(getHash(corner), getHash(corner + vec2(1.0, 0.0)), blend.x),
    mix(getHash(corner + vec2(0.0, 1.0)), getHash(corner + vec2(1.0, 1.0)), blend.x),
    blend.y
  );
}

float getDistance(float depth) {
  return nearPlane * farPlane / (farPlane - depth * (farPlane - nearPlane));
}

float getDataRain(ivec2 at) {
  if (at.x % 3 == 2 || at.y % 4 == 3) {
    return 0.0;
  }
  vec2 cellAt = vec2(at.x / 3, at.y / 4);
  float lane = getHash(vec2(cellAt.x, 3.0));
  float isLane = step(0.62, getHash(vec2(cellAt.x, 11.0)));
  float fall = fract(cellAt.y / (9.0 + 12.0 * lane) + time * (0.12 + 0.2 * lane) + lane * 7.0);
  float bit = step(0.42, getHash(vec2(cellAt.x, cellAt.y + floor(time * 1.6 + lane * 9.0) * 17.0)));
  return isLane * bit * (1.0 - fall) * (1.0 - fall);
}

vec3 getSky(ivec2 pixel) {
  vec2 across = (vec2(pixel) + 0.5) / lowSize;
  ivec2 at = pixel / int(skyDot);
  float aspect = lowSize.x / lowSize.y;
  float rise = clamp((across.y - horizon) / max(0.001, 1.0 - horizon), 0.0, 1.0);
  vec3 color = mix(horizonColor, topColor, pow(rise, 0.75));
  float star = step(0.9965, getHash(vec2(at))) * step(0.3, rise);
  color += star * starAmount * (0.35 + 0.3 * sin(time * 1.4 + float(at.x)));
  vec2 drift = vec2(across.x * aspect * 5.0 + time * 0.012, (across.y - horizon) * 21.0);
  float cloud = getNoise(drift) * 0.65 + getNoise(drift * 2.3 + 7.0) * 0.35;
  color = mix(color, cloudColor, smoothstep(0.55, 0.72, cloud) * cloudAmount * smoothstep(0.0, 0.04, rise));
  if (aurora > 0.0) {
    float reach = across.x * aspect;
    float curtain = 0.34 + 0.13 * sin(reach * 2.1 + time * 0.11) + 0.05 * sin(reach * 5.3 - time * 0.17);
    float glow = smoothstep(curtain - 0.04, curtain, rise) * (1.0 - smoothstep(curtain, curtain + 0.4, rise));
    float rays = 0.55 + 0.45 * getNoise(vec2(reach * 16.0 + time * 0.2, 2.0));
    vec3 tint = mix(vec3(0.33, 0.94, 0.7), vec3(0.52, 0.42, 0.95), smoothstep(curtain, curtain + 0.34, rise));
    color = mix(color, tint, clamp(glow * rays * aurora * 0.62, 0.0, 1.0));
  }
  float line = float(at.x % 16 == 0 || at.y % 16 == 0);
  color = mix(color, dataColor, line * gridAmount * 0.3 * (1.0 - rise));
  color = mix(color, dataColor, getDataRain(at) * dataAmount);
  color += flash * mix(vec3(0.5, 0.52, 0.8), vec3(0.85, 0.88, 1.0), cloud) * (1.0 - rise * 0.5);
  float side = abs((across.x - 0.6) * aspect);
  float slope = peak * (1.0 - side / (peak * 1.25));
  float height = across.y - horizon + 0.02;
  if (peak > 0.0) {
    float soft = 1.0 / lowSize.y;
    float snow = smoothstep(-soft, soft, height - peak * 0.62 - 0.012 * sin(side * 90.0));
    vec3 mountain = mix(mix(horizonColor, peakColor, 0.75), snowColor, snow);
    color = mix(color, mountain, smoothstep(-soft, soft, slope - height));
  }
  return color;
}

void main() {
  ivec2 last = ivec2(lowSize) - 1;
  ivec2 at = clamp(ivec2(floor(gl_FragCoord.xy / cell)), ivec2(0), last);
  vec4 drawn = texelFetch(colorMap, at, 0);
  float coverage = drawn.a;
  float depth = texelFetch(depthMap, at, 0).r;
  if (coverage > 0.0 && coverage < 1.0) {
    ivec2 sides[4] = ivec2[4](ivec2(-1, 0), ivec2(1, 0), ivec2(0, 1), ivec2(0, -1));
    for (int index = 0; index < 4; index += 1) {
      depth = min(depth, texelFetch(depthMap, clamp(at + sides[index], ivec2(0), last), 0).r);
    }
  }
  vec3 color = drawn.rgb / max(coverage, 0.001);
  float distanceHere = getDistance(depth);
  if (coverage == 0.0 || depth >= 1.0 || distanceHere - focus > fog.y) {
    color = getSky(at);
    depth = 1.0;
  } else {
    vec4 place = unproject * vec4((vec2(at) + 0.5) / lowSize * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    place /= place.w;
    float travelled = -place.z;
    float floorHeight = travelled * 0.028 + 0.0000011 * travelled * travelled * travelled;
    float reached = max(0.0, distanceHere - focus);
    float gridNear = mix(41.0, 24.0, gridAmount);
    vec2 gridAt = abs(fract(vec2(place.x, travelled) / 2.2 + 0.5) - 0.5) * 2.2;
    float onGrid = 1.0 - min(
      smoothstep(reached * 0.0011, reached * 0.0021, gridAt.x),
      smoothstep(reached * 0.0032, reached * 0.0052, gridAt.y)
    );
    float gridReach = smoothstep(gridNear, gridNear + 12.0, reached) * (1.0 - smoothstep(0.2, 0.5, place.y - floorHeight));
    color = mix(color, dataColor, onGrid * gridReach * gridAmount * 0.6);
    float bank = getNoise(vec2(place.x * 0.11 + time * 0.09, travelled * 0.2 - time * 0.02));
    float low = exp(-max(0.0, place.y - floorHeight - 0.4) * 0.42);
    float isMisty = step(mistSpan.x, travelled) * step(travelled, mistSpan.y);
    float reach = max(smoothstep(32.0, 54.0, reached), isMisty * 0.8);
    float locked = clamp((travelled - mistFrom) / 5.0, 0.0, 1.0);
    float mist = smoothstep(0.42, 0.78, bank) * low * max(reach, locked * 0.75) * mistStrength * 1.4;
    color = mix(color, mistColor, clamp(mist, 0.0, 1.0));
    float haze = 1.0 - (1.0 - smoothstep(fog.x, fog.y, reached)) * (1.0 - locked * 0.3);
    color = mix(color, horizonColor, clamp(haze, 0.0, 1.0));
    color *= 1.0 + flash * 0.5;
    if (coverage < 1.0) {
      color = mix(getSky(at), color, coverage);
      depth = coverage < 0.5 ? 1.0 : depth;
    }
  }
  fragColor = vec4(color, 1.0);
  gl_FragDepth = depth;
}
`;

export function createPixelPassMaterial(): RawShaderMaterial {
  return new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    depthFunc: AlwaysDepth,
    uniforms: {
      colorMap: { value: null },
      depthMap: { value: null },
      lowSize: { value: new Vector2(1, 1) },
      cell: { value: 1 },
      skyDot: { value: 1 },
      nearPlane: { value: 1 },
      farPlane: { value: 1 },
      unproject: { value: new Matrix4() },
      fog: { value: new Vector2(1, 2) },
      focus: { value: 0 },
      time: { value: 0 },
      mistFrom: { value: 0 },
      mistSpan: { value: new Vector2(0, 0) },
      topColor: { value: new Color() },
      horizonColor: { value: new Color() },
      peakColor: { value: new Color() },
      snowColor: { value: new Color() },
      cloudColor: { value: new Color() },
      mistColor: { value: new Color() },
      mistStrength: { value: 0 },
      cloudAmount: { value: 0 },
      starAmount: { value: 0 },
      aurora: { value: 0 },
      flash: { value: 0 },
      horizon: { value: 0.8 },
      peak: { value: 0 },
      dataColor: { value: new Color() },
      dataAmount: { value: 0 },
      gridAmount: { value: 0 },
    },
  });
}
