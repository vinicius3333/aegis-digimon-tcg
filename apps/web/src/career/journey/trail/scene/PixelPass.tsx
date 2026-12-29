import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  DepthTexture,
  Mesh,
  NearestFilter,
  Scene,
  UnsignedIntType,
  Vector3,
  WebGLRenderTarget,
  type PerspectiveCamera,
} from "three";
import { createPixelPassMaterial } from "@/career/journey/trail/scene/createPixelPassMaterial";
import { getPixelCell } from "@/career/journey/trail/scene/getPixelCell";
import type { PixelView } from "@/career/journey/trail/scene/PixelView";
import { setDisplayColor } from "@/career/journey/trail/scene/setDisplayColor";
import { trailCardLayer } from "@/career/journey/trail/scene/trailCardLayer";
import { trailFog } from "@/career/journey/trail/trailFog";
import type { TrailMood } from "@/career/journey/trail/TrailMood";
import type { TrailSceneThemeEntry } from "@/career/journey/trail/TrailSceneTheme";

const NEAREST_HORIZON = 30;
const FARTHEST_HORIZON = 150;
const FAR_AWAY = 1e6;
const SAMPLES = 4;
const SKY_DOT = 1.5;
const NO_MIST: MistSpan = { start: FAR_AWAY, end: FAR_AWAY };
const STORM_ROUND = 11;
const STORM_FLASHES = [
  { at: 3, strength: 0.5 },
  { at: 7.4, strength: 0.34 },
] as const;
const STORM_DECAY = 2.6;
const MOOD_COLORS = [
  ["topColor", "skyTop"],
  ["horizonColor", "skyHorizon"],
  ["peakColor", "peak"],
  ["snowColor", "peakSnow"],
  ["cloudColor", "cloud"],
  ["mistColor", "mist"],
  ["dataColor", "data"],
] as const;
const MOOD_AMOUNTS = ["mistStrength", "cloudAmount", "aurora", "dataAmount", "gridAmount"] as const;

type MistSpan = { start: number; end: number };

type Props = {
  readView: (camera: PerspectiveCamera) => PixelView;
  theme: TrailSceneThemeEntry;
  moods: readonly TrailMood[];
  mistFrom?: number;
  mistSpan?: MistSpan;
  reducedMotion: boolean;
};

function getStormFlash(time: number): number {
  const moment = time % STORM_ROUND;
  return STORM_FLASHES.reduce((light, { at, strength }) => {
    const since = moment - at;
    return since < 0 ? light : Math.max(light, strength * Math.min(1, since * 5) * Math.exp(-since * STORM_DECAY));
  }, 0);
}

function buildScreen(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  return geometry;
}

export function PixelPass({ readView, theme, moods, mistFrom = FAR_AWAY, mistSpan = NO_MIST, reducedMotion }: Props) {
  const pass = useMemo(() => {
    const material = createPixelPassMaterial();
    const target = new WebGLRenderTarget(1, 1, {
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthTexture: new DepthTexture(1, 1, UnsignedIntType),
      samples: SAMPLES,
    });
    const screen = new Mesh(buildScreen(), material);
    screen.frustumCulled = false;
    const scene = new Scene();
    scene.add(screen);
    material.uniforms.colorMap!.value = target.texture;
    material.uniforms.depthMap!.value = target.depthTexture;
    return { material, target, screen, scene, camera: new Camera(), ahead: new Vector3() };
  }, []);

  const skies = useMemo(
    () =>
      moods.map((mood) => {
        const colors = MOOD_COLORS.map(([, key]) => {
          const target = new Color();
          setDisplayColor({ target, value: mood[key] });
          return target;
        });
        return { mood, colors };
      }),
    [moods],
  );

  useEffect(() => {
    pass.material.uniforms.starAmount!.value = theme.starAmount;
  }, [pass, theme]);

  useEffect(() => {
    const { uniforms } = pass.material;
    uniforms.mistFrom!.value = Math.min(FAR_AWAY, mistFrom);
    uniforms.mistSpan!.value.set(mistSpan.start, mistSpan.end);
    uniforms.fog!.value.set(trailFog.near, trailFog.far);
  }, [pass, mistFrom, mistSpan]);

  useEffect(
    () => () => {
      pass.target.depthTexture?.dispose();
      pass.target.dispose();
      pass.screen.geometry.dispose();
      pass.material.dispose();
    },
    [pass],
  );

  useFrame(({ gl, scene, camera, clock }) => {
    const { uniforms } = pass.material;
    const lens = camera as PerspectiveCamera;
    const cell = getPixelCell(gl.domElement);
    const width = Math.ceil(gl.domElement.width / cell);
    const height = Math.ceil(gl.domElement.height / cell);
    if (pass.target.width !== width || pass.target.height !== height) {
      pass.target.setSize(width, height);
    }
    uniforms.lowSize!.value.set(width, height);
    uniforms.cell!.value = cell;
    uniforms.skyDot!.value = Math.max(1, Math.round((SKY_DOT * gl.getPixelRatio()) / cell));
    uniforms.nearPlane!.value = lens.near;
    uniforms.farPlane!.value = lens.far;
    uniforms.unproject!.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse).invert();
    const time = reducedMotion ? 0 : clock.elapsedTime;
    uniforms.time!.value = time;
    const { blend, focus, peak, getGroundHeight } = readView(lens);
    const here = skies[blend.index]!;
    const next = skies[blend.nextIndex]!;
    uniforms.focus!.value = focus;
    uniforms.peak!.value = peak;
    MOOD_COLORS.forEach(([name], index) => {
      uniforms[name]!.value.lerpColors(here.colors[index]!, next.colors[index]!, blend.amount);
    });
    for (const name of MOOD_AMOUNTS) {
      uniforms[name]!.value = here.mood[name] + (next.mood[name] - here.mood[name]) * blend.amount;
    }
    const storm = here.mood.storm + (next.mood.storm - here.mood.storm) * blend.amount;
    uniforms.flash!.value = storm > 0 ? storm * getStormFlash(time) : 0;
    for (let reach = NEAREST_HORIZON + focus; reach <= FARTHEST_HORIZON + focus; reach += 2) {
      const z = lens.position.z - reach;
      pass.ahead.set(lens.position.x, getGroundHeight(-z), z).applyMatrix4(lens.matrixWorldInverse);
      if (-pass.ahead.z >= trailFog.far + focus) {
        uniforms.horizon!.value = pass.ahead.applyMatrix4(lens.projectionMatrix).y * 0.5 + 0.5;
        break;
      }
    }
    gl.autoClear = false;
    lens.layers.set(0);
    gl.setRenderTarget(pass.target);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(scene, lens);
    gl.setRenderTarget(null);
    gl.render(pass.scene, pass.camera);
    lens.layers.set(trailCardLayer);
    gl.render(scene, lens);
    lens.layers.set(0);
  }, 1);

  return null;
}
