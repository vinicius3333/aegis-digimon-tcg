import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { getRoguelikePrize } from "@aegis/shared/roguelike/getRoguelikePrize";
import { CareerLoot } from "@/career/result/CareerLoot";

type Props = { run: Pick<RoguelikeRun, "wins" | "fullGames">; victories: readonly string[] };

export function RoguelikePrizeRow({ run, victories }: Props) {
  return <CareerLoot productIds={[]} {...getRoguelikePrize({ run, victories })} />;
}
