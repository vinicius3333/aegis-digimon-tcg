import { Perk } from "@aegis/shared/roguelike/Perk";
import { roguelikeRules } from "@aegis/shared/roguelike/roguelikeRules";
import { CareerCardFace } from "@/career/CareerCardFace";
import { findCareerGuideStarters } from "@/career/guide/findCareerGuideStarters";
import { HudIcon } from "@/career/shell/HudIcon";
import { careerStarterKeyCards } from "@/career/start/careerStarterKeyCards";
import { cardSleeveById } from "@/design/sleeve";
import { useTranslation } from "@/i18n/useTranslation";

const offer = [Perk.ASSAULT.value, Perk.FAST_EVOLUTION.value, Perk.FORTRESS.value];
const PERK_SIZE = 42;
const ARROW_SIZE = 22;

type Props = { starter: string | undefined };

export function RoguelikeLoop({ starter }: Props) {
  const { t } = useTranslation();
  const [{ value }] = findCareerGuideStarters(starter);
  const sleeve = cardSleeveById("digimon-standard");
  return (
    <ol className="arena-loop">
      <li>
        <span className="arena-loop__fan" aria-hidden="true">
          {offer.map((perk) => (
            <HudIcon key={perk} name={`perk-${perk}`} size={PERK_SIZE} />
          ))}
        </span>
        <strong>{t("roguelike.loop.perk", { offer: roguelikeRules.offerSize })}</strong>
      </li>
      <li>
        <HudIcon name="next" size={ARROW_SIZE} />
        <span className="arena-loop__fan" aria-hidden="true">
          {careerStarterKeyCards[value].map((cardId) => (
            <CareerCardFace key={cardId} cardId={cardId} decorative />
          ))}
        </span>
        <strong>{t("roguelike.loop.deck")}</strong>
      </li>
      <li>
        <HudIcon name="next" size={ARROW_SIZE} />
        <span className="arena-loop__fan" aria-hidden="true">
          <img src={sleeve.src} alt="" draggable={false} />
          <img src={sleeve.src} alt="" draggable={false} />
          <b className="career-versus">VS</b>
        </span>
        <strong>{t("roguelike.loop.rival")}</strong>
      </li>
    </ol>
  );
}
