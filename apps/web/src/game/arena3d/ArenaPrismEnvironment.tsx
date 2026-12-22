import type { ArenaEnvironmentSceneProps } from "@/game/arena3d/ArenaEnvironmentSceneProps";
import { ArenaPrismFloor } from "@/game/arena3d/ArenaPrismFloor";

export function ArenaPrismEnvironment({ colors, ripples, activeSide }: ArenaEnvironmentSceneProps) {
  const haze = colors.isLight ? "#efe6ff" : "#120f2a";
  return (
    <>
      <color attach="background" args={[haze]} />
      <fog attach="fog" args={[haze, 24, 60]} />
      <ArenaPrismFloor colors={colors} ripples={ripples} activeSide={activeSide} />
    </>
  );
}
