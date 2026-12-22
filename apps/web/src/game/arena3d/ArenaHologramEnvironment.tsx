import type { ArenaEnvironmentSceneProps } from "@/game/arena3d/ArenaEnvironmentSceneProps";
import { ArenaHologramFloor } from "@/game/arena3d/ArenaHologramFloor";

export function ArenaHologramEnvironment({ colors, ripples, activeSide, quality }: ArenaEnvironmentSceneProps) {
  const haze = colors.isLight ? "#e8eefb" : "#03060f";
  return (
    <>
      <color attach="background" args={[haze]} />
      <fog attach="fog" args={[haze, 26, 64]} />
      <ArenaHologramFloor colors={colors} ripples={ripples} activeSide={activeSide} quality={quality} />
    </>
  );
}
