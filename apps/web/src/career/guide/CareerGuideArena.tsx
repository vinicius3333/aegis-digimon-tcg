import { Perk } from "@aegis/shared/roguelike/Perk";
import { roguelikePrizes } from "@aegis/shared/roguelike/roguelikePrizes";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { CareerCardFace } from "@/career/CareerCardFace";
import { findCareerGuideStarters } from "@/career/guide/findCareerGuideStarters";
import { RoguelikeTrack } from "@/career/roguelike/RoguelikeTrack";
import { HudIcon } from "@/career/shell/HudIcon";
import { careerStarterKeyCards } from "@/career/start/careerStarterKeyCards";
import { PerkFace } from "@/game/perks/PerkFace";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/fight/fight.css";
import "@/career/roguelike/roguelike.css";

const chosenPerk = Perk.FAST_EVOLUTION.value;
const offer = [Perk.POWER.value, chosenPerk, Perk.RESOURCES.value];
const run = { wins: roguelikeRules.winsToFinish - 2, hearts: roguelikeRules.hearts - 1 };

type Props = { starter: string | undefined };

export function CareerGuideArena({ starter }: Props) {
  const { t } = useTranslation();
  const { winsToFinish, hearts } = roguelikeRules;
  const [{ value, coverCardId }] = findCareerGuideStarters(starter);
  const pay = [
    { label: t("roguelike.pay.win"), bits: roguelikePrizes.winBits },
    { label: t("roguelike.pay.loss"), bits: roguelikePrizes.lossBits },
  ];
  return (
    <div className="career-guide__run">
      <div className="career-guide__offer">
        {offer.map((perk) => (
          <span key={perk} className="perk-card" data-chosen={perk === chosenPerk || undefined}>
            <PerkFace perk={perk} />
          </span>
        ))}
      </div>
      <HudIcon name="next" size={34} />
      <div className="career-guide__cards">
        {[coverCardId, ...careerStarterKeyCards[value]].map((cardId) => (
          <CareerCardFace key={cardId} cardId={cardId} decorative />
        ))}
      </div>
      <HudIcon name="next" size={34} />
      <div className="career-window career-guide__goal">
        <strong>{t("roguelike.step.run", { wins: winsToFinish, losses: hearts })}</strong>
        <RoguelikeTrack run={run} />
        <ul className="career-loot">
          {pay.map(({ label, bits }) => (
            <li key={label}>
              {label}
              <HudIcon name="bits" size={24} />
              <b>+{bits}</b>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
