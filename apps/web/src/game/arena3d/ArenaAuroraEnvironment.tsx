import { ArenaAuroraFloor } from "@/game/arena3d/ArenaAuroraFloor";
import type { ArenaEnvironmentSceneProps } from "@/game/arena3d/ArenaEnvironmentSceneProps";

export function ArenaAuroraEnvironment({ colors, ripples, activeSide }: ArenaEnvironmentSceneProps) {
  const haze = colors.isLight ? "#f3dcef" : "#140c26";
  return (
    <>
      <color attach="background" args={[haze]} />
      <fog attach="fog" args={[haze, 26, 70]} />
      <ArenaAuroraFloor colors={colors} ripples={ripples} activeSide={activeSide} />
    </>
  );
}
