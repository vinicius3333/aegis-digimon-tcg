import { Perk } from "#shared/roguelike/Perk";

export function countTurnsToGiantWave(turnCount: number): number {
  const { turns } = Perk.GIANT_WAVE.numbers;
  const passed = turnCount % turns;
  return turnCount > 0 && passed === 0 ? 0 : turns - passed;
}
