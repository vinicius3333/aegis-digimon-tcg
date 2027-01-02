import type { Perk } from "#shared/roguelike/Perk";
import { roguelikeRules } from "#shared/roguelike/roguelikeRules";
import { RoguelikeRunStatus } from "#shared/roguelike/RoguelikeRunStatus";

type Progress = { wins: number; hearts: number; perks: readonly Perk[] };
type Params = { run: Progress; won: boolean };

export function settleRoguelikeRun({ run, won }: Params) {
  const wins = run.wins + (won ? 1 : 0);
  const hearts = Math.max(0, run.hearts - (won ? 0 : 1));
  const isFinished = wins >= roguelikeRules.winsToFinish || hearts === 0;
  return {
    wins,
    hearts,
    status: isFinished ? RoguelikeRunStatus.FINISHED.value : RoguelikeRunStatus.PLAYING.value,
    perks: won ? [...run.perks] : run.perks.slice(0, -1),
    lostPerk: won ? null : (run.perks.at(-1) ?? null),
  };
}
