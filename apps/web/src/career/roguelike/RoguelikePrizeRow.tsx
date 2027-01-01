import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { getRoguelikePrize } from "@aegis/shared/roguelike/getRoguelikePrize";
import { CareerLoot } from "@/career/result/CareerLoot";

type Props = {
  label: string;
  run: Pick<RoguelikeRun, "wins" | "fullGames">;
  victories: readonly string[];
  isGoal?: boolean;
};

export function RoguelikePrizeRow({ label, run, victories, isGoal = false }: Props) {
  return (
    <div data-bonus={isGoal || undefined} data-open={isGoal || undefined}>
      <dt>{label}</dt>
      <dd>
        <CareerLoot productIds={[]} {...getRoguelikePrize({ run, victories })} />
      </dd>
    </div>
  );
}
