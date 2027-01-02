import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Color, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene } from "three";

type Props = {
  reducedMotion: boolean;
  hasFloor: boolean;
};

type Softbox = {
  position: [number, number, number];
  size: [number, number];
  color: string;
  strength: number;
};

const SOFTBOXES: readonly Softbox[] = [
  { position: [0, 7, 4], size: [8, 2.4], color: "#fff6ea", strength: 9 },
  { position: [-6, 1.5, 4], size: [1.1, 9], color: "#bcd6ff", strength: 9 },
  { position: [6, 1.5, 4], size: [1.1, 9], color: "#ffd0ea", strength: 8 },
  { position: [2.2, 3, 9], size: [0.5, 9], color: "#ffffff", strength: 5 },
  { position: [0, 2, 10], size: [12, 7], color: "#eef3ff", strength: 0.75 },
  { position: [0, 4, -8], size: [9, 3], color: "#9dbdff", strength: 5 },
];

function buildStudio(): Scene {
  const studio = new Scene();
  studio.background = new Color("#1a2338");
  for (const { position, size, color, strength } of SOFTBOXES) {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide });
    const panel = new Mesh(new PlaneGeometry(...size), material);
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  }
  return studio;
}

function disposeStudio(studio: Scene) {
  studio.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      object.material.dispose();
    }
  });
}

export function PackStudioLighting({ reducedMotion, hasFloor }: Props) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const environment = useMemo(() => {
    const generator = new PMREMGenerator(gl);
    const studio = buildStudio();
    const target = generator.fromScene(studio, 0.02);
    disposeStudio(studio);
    generator.dispose();
    return target;
  }, [gl]);

  useEffect(() => {
    const previous = scene.environment;
    scene.environment = environment.texture;
    return () => {
      scene.environment = previous;
      environment.dispose();
    };
  }, [environment, scene]);

  useFrame((state) => {
    scene.environmentRotation.y = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.55) * 0.4;
  });

  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight
        castShadow={hasFloor}
        position={[2, 7, 6]}
        intensity={1.7}
        color="#fff3e4"
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.001}
        shadow-normalBias={0.03}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <directionalLight position={[-5, 3, 2]} intensity={0.7} color="#a8c5ff" />
      {hasFloor ? (
        <mesh receiveShadow rotation-x={-Math.PI / 2} position-y={-0.035}>
          <planeGeometry args={[80, 80]} />
          <shadowMaterial color="#01030a" opacity={0.55} />
        </mesh>
      ) : null}
    </>
  );
}
