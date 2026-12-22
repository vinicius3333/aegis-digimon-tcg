import { ArenaArtBackdrop } from "@/game/arena3d/ArenaArtBackdrop";
import type { ArenaEnvironmentSceneProps } from "@/game/arena3d/ArenaEnvironmentSceneProps";
import { ArenaGridFloor } from "@/game/arena3d/ArenaGridFloor";

export function ArenaGridEnvironment({ colors, ripples, activeSide, artSrc }: ArenaEnvironmentSceneProps) {
  return (
    <>
      <color attach="background" args={[colors.surface]} />
      <fog attach="fog" args={[colors.surface, 18, 52]} />
      <ArenaArtBackdrop src={artSrc} isLight={colors.isLight} />
      <ArenaGridFloor colors={colors} ripples={ripples} activeSide={activeSide} />
    </>
  );
}
