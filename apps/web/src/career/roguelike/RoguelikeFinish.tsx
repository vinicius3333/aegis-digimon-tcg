import type { RoguelikeRun } from "@aegis/shared/roguelike/RoguelikeRun";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { RoguelikeLives } from "@/career/roguelike/RoguelikeLives";
import { RoguelikePanel } from "@/career/roguelike/RoguelikePanel";
import { RoguelikePlate } from "@/career/roguelike/RoguelikePlate";
import { RoguelikePrizeRow } from "@/career/roguelike/RoguelikePrizeRow";
import { RoguelikeScene } from "@/career/roguelike/RoguelikeScene";
import { CareerButton } from "@/career/shell/CareerButton";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { run: RoguelikeRun; victories: readonly string[]; busy: boolean; onClaim: () => void };

export function RoguelikeFinish({ run, victories, busy, onClaim }: Props) {
  const { t } = useTranslation();
  const { wins, hearts } = run;
  const { winsToFinish: total } = roguelikeRules;
  return (
    <RoguelikeScene>
      <RoguelikePlate title={t("roguelike.track.wins", { wins, total })}>
        <RoguelikeLives lives={hearts} />
      </RoguelikePlate>
      <RoguelikePanel
        note={wins === total ? t("roguelike.result.complete") : t("roguelike.result.over")}
        victories={victories}
        wins={wins}
      >
        <RoguelikePrizeRow isGoal label={t("roguelike.prize.yours")} run={run} victories={victories} />
      </RoguelikePanel>
      <CareerButton isMain icon="gift" disabled={busy} onClick={onClaim}>
        {t("roguelike.claim")}
      </CareerButton>
    </RoguelikeScene>
  );
}
