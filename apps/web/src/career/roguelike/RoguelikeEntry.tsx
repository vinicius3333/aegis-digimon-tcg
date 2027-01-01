import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { roguelikePrizes } from "@aegis/shared/roguelike/roguelikePrizes";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { RoguelikeLives } from "@/career/roguelike/RoguelikeLives";
import { RoguelikePanel } from "@/career/roguelike/RoguelikePanel";
import { RoguelikePlate } from "@/career/roguelike/RoguelikePlate";
import { RoguelikePrizeRow } from "@/career/roguelike/RoguelikePrizeRow";
import { RoguelikeScene } from "@/career/roguelike/RoguelikeScene";
import { CareerButton } from "@/career/shell/CareerButton";
import { HudIcon } from "@/career/shell/HudIcon";
import { PerkFace } from "@/game/perks/PerkFace";
import { useTranslation } from "@/i18n/useTranslation";

const shownPerks = [Perk.FORTRESS.value, Perk.DOUBLE_STRIKE.value];

type Props = { victories: CareerProfile["victories"]; busy: boolean; onStart: () => void };

export function RoguelikeEntry({ victories, busy, onStart }: Props) {
  const { t } = useTranslation();
  const { winsToFinish: wins, hearts } = roguelikeRules;
  const { winBits, lossBits } = roguelikePrizes;
  return (
    <RoguelikeScene
      stage={
        <ul className="perk-picker" aria-hidden="true">
          {shownPerks.map((perk) => (
            <li key={perk} className="perk-card">
              <PerkFace perk={perk} />
            </li>
          ))}
        </ul>
      }
    >
      <RoguelikePlate title={t("roguelike.step.run", { wins })}>
        <RoguelikeLives lives={hearts} />
      </RoguelikePlate>
      <RoguelikePanel note={t("roguelike.entry.perks")} victories={victories}>
        <RoguelikePrizeRow
          isGoal
          label={t("roguelike.prize.goal", { wins })}
          run={{ wins, fullGames: 1 }}
          victories={victories}
        />
        <div>
          <dt>{t("roguelike.pay.match")}</dt>
          <dd>
            <ul className="career-loot">
              <li>
                {t("roguelike.pay.win")}
                <HudIcon name="bits" size={24} />
                <b>+{winBits}</b>
              </li>
              <li>
                {t("roguelike.pay.loss")}
                <HudIcon name="bits" size={24} />
                <b>+{lossBits}</b>
              </li>
            </ul>
          </dd>
        </div>
      </RoguelikePanel>
      <CareerButton isMain disabled={busy} onClick={onStart}>
        {t("roguelike.start")}
      </CareerButton>
    </RoguelikeScene>
  );
}
