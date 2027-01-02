import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
  PointLight,
  Points,
  ShaderMaterial,
  type Texture,
} from "three";
import { PackOpeningPhase } from "@/packOpening/PackOpeningPhase";
import { getPackTearProgress } from "@/packOpening/scene/getPackTearProgress";
import { PACK_SHAPE } from "@/packOpening/scene/packShape";
import { PACK_TEAR_TIMELINE } from "@/packOpening/scene/packTearTimeline";

type Vector = [number, number, number];

type Props = {
  playbackRate: number;
  phase: PackOpeningPhase;
  phaseStartedAt: RefObject<number>;
  chargePosition: Vector;
  packScale: number;
  special: boolean;
  energyColor: string;
  hitColor: string;
  prismatic: boolean;
  reducedMotion: boolean;
  particleShare: number;
};

const WHITE = new Color("#ffffff");
const STREAM_COUNT = 170;
const SPARK_COUNT = 260;
const TEAR_SPARK_SHARE = 0.6;
const SPARK_GRAVITY = 2.6;
const GLITTER_COUNT = 140;
const PILLAR_HEIGHT = 8;

const PLAIN_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PILLAR_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float across = 1.0 - abs(vUv.x - 0.5) * 2.0;
    float core = pow(max(across, 0.0), 6.0) * 2.2 + pow(max(across, 0.0), 1.5) * 0.45;
    float fall = smoothstep(1.0, 0.1, vUv.y) * smoothstep(0.0, 0.06, vUv.y);
    float flicker = 0.85 + 0.15 * sin(vUv.y * 40.0 - uTime * 30.0);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.45) * core * fall * flicker * uIntensity, 1.0);
  }
`;

const SHOCKWAVE_FRAGMENT_SHADER = `
  uniform float uProgress;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float radius = length(vUv - 0.5) * 2.0;
    float front = exp(-pow((radius - uProgress) * 22.0, 2.0));
    float wake = smoothstep(uProgress, 0.0, radius) * 0.25 * step(radius, uProgress);
    float fade = (1.0 - uProgress) * step(0.0, uProgress) * step(uProgress, 1.0);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), front * 0.4) * (front * 0.9 + wake * 0.6) * fade, 1.0);
  }
`;

function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function buildGlowTexture(): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.2, "rgba(255,255,255,0.5)");
    gradient.addColorStop(0.5, "rgba(255,255,255,0.12)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(canvas);
}

const PARTICLE_VERTEX_SHADER = `
  attribute float aAlpha;
  attribute float aSize;
  uniform float uScale;
  varying float vAlpha;
  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    float pointSize = aSize * uScale / max(-viewPosition.z, 0.001);
    vAlpha = aAlpha * smoothstep(2.0, 5.0, pointSize);
    gl_PointSize = pointSize;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    vec2 point = gl_PointCoord - 0.5;
    float distanceSquared = dot(point, point) * 4.0;
    if (distanceSquared > 1.0) {
      discard;
    }
    float glow = exp(-distanceSquared * 4.0) * (1.0 - distanceSquared) + exp(-distanceSquared * 30.0) * 0.6;
    gl_FragColor = vec4(uColor * glow * vAlpha * uOpacity, 1.0);
  }
`;

function buildParticleMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: PARTICLE_VERTEX_SHADER,
    fragmentShader: PARTICLE_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uColor: { value: new Color() }, uOpacity: { value: 0 }, uScale: { value: 1 } },
  });
}

type ShaderParams = {
  fragmentShader: string;
  uniforms: Record<string, { value: unknown }>;
};

function buildGlowShader({ fragmentShader, uniforms }: ShaderParams): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: PLAIN_VERTEX_SHADER,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

function buildSeeds(count: number, dimensions: number): Float32Array {
  return Float32Array.from({ length: count * dimensions }, () => Math.random());
}

type ParticleGeometryParams = {
  count: number;
  minimumSize: number;
  maximumSize: number;
};

function buildParticleGeometry({ count, minimumSize, maximumSize }: ParticleGeometryParams): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aAlpha", new BufferAttribute(new Float32Array(count), 1));
  geometry.setAttribute(
    "aSize",
    new BufferAttribute(
      Float32Array.from({ length: count }, () => minimumSize + Math.random() * (maximumSize - minimumSize)),
      1,
    ),
  );
  return geometry;
}

type ParticleUniformParams = {
  material: ShaderMaterial;
  color: Color;
  opacity: number;
  scale: number;
};

function setParticleUniforms({ material, color, opacity, scale }: ParticleUniformParams) {
  material.uniforms.uColor!.value.copy(color);
  material.uniforms.uOpacity!.value = opacity;
  material.uniforms.uScale!.value = scale;
}

export function OpeningEffects({
  playbackRate,
  phase,
  phaseStartedAt,
  chargePosition,
  packScale,
  special,
  energyColor,
  hitColor,
  prismatic,
  reducedMotion,
  particleShare,
}: Props) {
  const pillar = useRef<Mesh>(null);
  const flash = useRef<Mesh>(null);
  const shockwave = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  const stream = useRef<Points>(null);
  const sparks = useRef<Points>(null);
  const glitter = useRef<Points>(null);
  const openedScale = packScale * PACK_SHAPE.openScale;
  const mouthHeight = PACK_SHAPE.tearHeight * openedScale;
  const mouthWidth = PACK_SHAPE.width * openedScale;
  const energy = useMemo(() => new Color(energyColor), [energyColor]);
  const hit = useMemo(() => new Color(hitColor), [hitColor]);
  const color = useMemo(() => new Color(), []);
  const glowSprite = useMemo(buildGlowTexture, []);
  const particleColor = useMemo(() => new Color(), []);
  const materials = useMemo(
    () => ({
      pillar: buildGlowShader({
        fragmentShader: PILLAR_FRAGMENT_SHADER,
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 }, uColor: { value: new Color() } },
      }),
      shockwave: buildGlowShader({
        fragmentShader: SHOCKWAVE_FRAGMENT_SHADER,
        uniforms: { uProgress: { value: -1 }, uColor: { value: new Color() } },
      }),
      stream: buildParticleMaterial(),
      sparks: buildParticleMaterial(),
      glitter: buildParticleMaterial(),
    }),
    [],
  );
  const streamSeeds = useMemo(() => buildSeeds(STREAM_COUNT, 3), []);
  const sparkSeeds = useMemo(() => buildSeeds(SPARK_COUNT, 3), []);
  const glitterSeeds = useMemo(() => buildSeeds(GLITTER_COUNT, 3), []);
  const streamGeometry = useMemo(
    () => buildParticleGeometry({ count: STREAM_COUNT, minimumSize: 0.07, maximumSize: 0.14 }),
    [],
  );
  const sparkGeometry = useMemo(
    () => buildParticleGeometry({ count: SPARK_COUNT, minimumSize: 0.06, maximumSize: 0.13 }),
    [],
  );
  const glitterGeometry = useMemo(
    () => buildParticleGeometry({ count: GLITTER_COUNT, minimumSize: 0.06, maximumSize: 0.11 }),
    [],
  );

  useEffect(() => {
    for (const geometry of [streamGeometry, sparkGeometry, glitterGeometry]) {
      geometry.setDrawRange(0, geometry.getAttribute("position").count * particleShare);
    }
  }, [particleShare, streamGeometry, sparkGeometry, glitterGeometry]);

  useEffect(
    () => () => {
      for (const material of Object.values(materials)) {
        material.dispose();
      }
      for (const geometry of [streamGeometry, sparkGeometry, glitterGeometry]) {
        geometry.dispose();
      }
      glowSprite.dispose();
    },
    [materials, streamGeometry, sparkGeometry, glitterGeometry, glowSprite],
  );

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const elapsed = (time - (phaseStartedAt.current ?? 0)) * playbackRate;
    const motion = reducedMotion ? 0 : 1;
    const charging = phase === PackOpeningPhase.CHARGING.value;
    const bursting = phase === PackOpeningPhase.BURST.value;
    const charge = charging ? clampUnit(elapsed / PackOpeningPhase.CHARGING.durationSeconds) : 0;
    const blast = bursting ? clampUnit(elapsed / PackOpeningPhase.BURST.durationSeconds) : 1;
    const tear = bursting ? getPackTearProgress(elapsed) * motion : 0;
    const sinceTorn = bursting ? elapsed - PACK_TEAR_TIMELINE.tearSeconds : -1;
    const colorMix = bursting ? 1 : clampUnit((charge - 0.4) / 0.45);
    const pointScale = state.size.height * state.viewport.dpr * 0.5;
    if (prismatic && colorMix > 0) {
      color.setHSL((time * 0.45) % 1, 0.95, 0.62);
      color.lerp(energy, 1 - colorMix);
    } else {
      color.copy(energy).lerp(hit, colorMix);
    }

    if (stream.current) {
      stream.current.visible = charging && motion > 0;
      if (stream.current.visible) {
        const positions = streamGeometry.getAttribute("position") as BufferAttribute;
        const alphas = streamGeometry.getAttribute("aAlpha") as BufferAttribute;
        for (let index = 0; index < STREAM_COUNT * particleShare; index += 1) {
          const seedAngle = (streamSeeds[index * 3] ?? 0) * Math.PI * 2;
          const seedRadius = 0.9 + (streamSeeds[index * 3 + 1] ?? 0) * 1.1;
          const seedPhase = streamSeeds[index * 3 + 2] ?? 0;
          const travel = (seedPhase + time * (0.35 + charge * 1.1)) % 1;
          const pull = travel ** 2.2;
          const radius = seedRadius * (1 - pull);
          const angle = seedAngle + travel * (1.5 + charge * 3);
          positions.setXYZ(
            index,
            Math.cos(angle) * radius,
            -chargePosition[1] * (1 - travel),
            Math.sin(angle) * radius * 0.7,
          );
          alphas.setX(index, Math.sin(travel * Math.PI) ** 1.5);
        }
        positions.needsUpdate = true;
        alphas.needsUpdate = true;
      }
      setParticleUniforms({
        material: materials.stream,
        color,
        opacity: clampUnit(charge * 2.2) * 0.85,
        scale: pointScale,
      });
    }

    if (sparks.current) {
      sparks.current.visible = bursting && motion > 0;
      if (sparks.current.visible) {
        const positions = sparkGeometry.getAttribute("position") as BufferAttribute;
        const alphas = sparkGeometry.getAttribute("aAlpha") as BufferAttribute;
        for (let index = 0; index < SPARK_COUNT * particleShare; index += 1) {
          const seedBirth = sparkSeeds[index * 3] ?? 0;
          const seedAngle = (sparkSeeds[index * 3 + 1] ?? 0) * 2 - 1;
          const seedSpeed = sparkSeeds[index * 3 + 2] ?? 0;
          const followsTear = index < SPARK_COUNT * particleShare * TEAR_SPARK_SHARE;
          const birth = PACK_TEAR_TIMELINE.tearSeconds * (followsTear ? seedBirth : 1);
          const across = followsTear ? getPackTearProgress(birth) : seedBirth;
          const age = elapsed - birth;
          const lifetime = 0.35 + seedSpeed * 0.75;
          const travel = (1 - Math.exp(-Math.max(0, age) * 3.4)) / 3.4;
          const speed = 1.6 + seedSpeed * (followsTear ? 2.6 : 4.8);
          positions.setXYZ(
            index,
            (across - 0.5) * mouthWidth + seedAngle * speed * travel * 0.8,
            speed * travel - SPARK_GRAVITY * Math.max(0, age) ** 2 * 0.5,
            0.1 + Math.cos(index * 2.4) * speed * travel * 0.35,
          );
          alphas.setX(index, age > 0 ? (1 - clampUnit(age / lifetime)) ** 1.5 : 0);
        }
        positions.needsUpdate = true;
        alphas.needsUpdate = true;
      }
      setParticleUniforms({
        material: materials.sparks,
        color: particleColor.copy(WHITE).lerp(color, 0.6),
        opacity: 0.95,
        scale: pointScale,
      });
    }

    if (glitter.current) {
      glitter.current.visible = bursting && motion > 0;
      if (glitter.current.visible) {
        const positions = glitterGeometry.getAttribute("position") as BufferAttribute;
        const alphas = glitterGeometry.getAttribute("aAlpha") as BufferAttribute;
        for (let index = 0; index < GLITTER_COUNT * particleShare; index += 1) {
          const seedX = (glitterSeeds[index * 3] ?? 0) * 2 - 1;
          const seedY = glitterSeeds[index * 3 + 1] ?? 0;
          const seedZ = glitterSeeds[index * 3 + 2] ?? 0;
          const bloom = 1 - Math.exp(-Math.max(0, sinceTorn) * 2.5);
          positions.setXYZ(
            index,
            seedX * 3.4 * bloom + Math.sin(time * 1.3 + index) * 0.08,
            (seedY * 2 - 1) * bloom - Math.max(0, sinceTorn) * 0.3,
            (seedZ - 0.5) * 1.6 * bloom,
          );
          alphas.setX(index, 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 4 + seedX * 23 + seedY * 17)));
        }
        positions.needsUpdate = true;
        alphas.needsUpdate = true;
      }
      setParticleUniforms({
        material: materials.glitter,
        color: particleColor.copy(WHITE).lerp(color, 0.35),
        opacity: clampUnit(sinceTorn / 0.3) * (1 - blast) * (special ? 0.9 : 0.45),
        scale: pointScale,
      });
    }

    if (pillar.current) {
      const pillarIntensity = special ? tear * (1 - clampUnit((sinceTorn - 0.1) / 0.5)) * 0.7 : 0;
      pillar.current.visible = pillarIntensity > 0.01;
      const pillarStretch = 0.3 + tear * 0.7;
      pillar.current.scale.set(0.4 + tear * 0.6, pillarStretch, 1);
      pillar.current.position.y = (PILLAR_HEIGHT / 2) * pillarStretch - 0.3;
      const uniforms = materials.pillar.uniforms;
      uniforms.uTime!.value = time;
      uniforms.uIntensity!.value = pillarIntensity;
      uniforms.uColor!.value.copy(color);
    }

    const flashLevel = sinceTorn >= 0 ? Math.max(0, 1 - sinceTorn / 0.35) : 0;
    if (flash.current) {
      flash.current.visible = flashLevel > 0;
      flash.current.scale.set(1.8 + (1 - flashLevel) * 2.4, 0.7 + (1 - flashLevel) * 0.9, 1);
      flash.current.lookAt(state.camera.position);
      const material = flash.current.material as MeshBasicMaterial;
      material.color.copy(WHITE).lerp(color, 0.6);
      material.opacity = flashLevel * (special ? 0.75 : 0.4);
    }

    if (shockwave.current) {
      const wave = sinceTorn >= 0 ? clampUnit(sinceTorn / 1.1) : -1;
      shockwave.current.visible = wave >= 0 && wave < 1;
      materials.shockwave.uniforms.uProgress!.value = wave;
      materials.shockwave.uniforms.uColor!.value.copy(color);
    }

    if (light.current) {
      light.current.color.copy(color);
      light.current.intensity = charging ? charge * charge * 2.5 : flashLevel * 9 + tear * (1 - blast) * 5;
    }
  });

  return (
    <>
      <group position={chargePosition}>
        <points ref={glitter} geometry={glitterGeometry} material={materials.glitter} visible={false} />
        <points ref={stream} geometry={streamGeometry} material={materials.stream} visible={false} />
      </group>
      <group position={[chargePosition[0], chargePosition[1] + mouthHeight, chargePosition[2]]}>
        <pointLight ref={light} distance={10} intensity={0} />
        <points ref={sparks} geometry={sparkGeometry} material={materials.sparks} visible={false} />
        <mesh ref={pillar} position-z={-0.2} material={materials.pillar} visible={false}>
          <planeGeometry args={[1.4, PILLAR_HEIGHT]} />
        </mesh>
        <mesh ref={flash} visible={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={glowSprite}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
            toneMapped={false}
            opacity={0}
          />
        </mesh>
      </group>
      <mesh
        ref={shockwave}
        position={[chargePosition[0], 0.02, chargePosition[2]]}
        rotation-x={-Math.PI / 2}
        material={materials.shockwave}
        visible={false}
      >
        <planeGeometry args={[16, 16]} />
      </mesh>
    </>
  );
}
