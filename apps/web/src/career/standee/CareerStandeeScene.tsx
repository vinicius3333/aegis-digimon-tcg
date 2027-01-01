import { Canvas } from "@react-three/fiber";
import { cityMoods } from "@/career/city/scene/cityMoods";
import { trailCardLayer } from "@/career/journey/trail/scene/trailCardLayer";
import { TrailSceneTheme } from "@/career/journey/trail/TrailSceneTheme";
import { NamedStandee } from "@/career/standee/NamedStandee";
import { useDarkMode } from "@/design/darkMode";

const MAXIMUM_PIXEL_RATIO = 2;
const SPOT = { x: 0, y: 0, z: 0, scale: 1 } as const;

type Props = { name: string };

export function CareerStandeeScene({ name }: Props) {
  const theme = useDarkMode() ? TrailSceneTheme.DUSK : TrailSceneTheme.DAY;
  return (
    <Canvas
      flat
      frameloop="demand"
      resize={{ offsetSize: true }}
      dpr={Math.min(MAXIMUM_PIXEL_RATIO, window.devicePixelRatio)}
      camera={{ fov: 20.8, near: 1, far: 60, position: [0, 3.9, 10] }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 1.5, 0);
        camera.layers.set(trailCardLayer);
      }}
    >
      <NamedStandee
        name={name}
        spot={SPOT}
        height={3}
        maximumWidth={3.6}
        lean={0.1}
        isSelected
        isClear
        light={theme.cardLight}
        night={cityMoods[theme.value].night}
        reducedMotion
      />
    </Canvas>
  );
}
