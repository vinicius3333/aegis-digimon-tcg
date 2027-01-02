import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { careerLoanPrefix } from "@aegis/shared/career/careerLoanPrefix";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { listCareerLenders } from "@/career/fight/listCareerLenders";
import { HudIcon } from "@/career/shell/HudIcon";
import { getRivalLineKey } from "@/career/talk/getRivalLineKey";
import { RivalMoment } from "@/career/talk/RivalMoment";
import { playSound } from "@/design/sound";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { foe: CareerFoe; region: CareerRegion; profile: CareerProfile; onNavigate: (route: CareerRoute) => void };

export function CareerResultTip({ foe, region, profile, onNavigate }: Props) {
  const { t } = useTranslation();
  const hasBoosters = Object.values(profile.collection.packs).some((count) => count > 0);
  const lender = listCareerLenders({ region, victories: profile.victories }).at(-1);
  const deckId = lender ? careerLoanPrefix + lender.id : undefined;
  const isNewDeck = deckId !== undefined && careerDeckPreference.read() !== deckId;

  function go(route: CareerRoute) {
    playSound("confirm");
    onNavigate(route);
  }

  function tryDeck(id: string) {
    careerDeckPreference.save(id);
    go({ section: CareerSection.FIGHT.value, id: foe.id });
  }

  if (hasBoosters) {
    return (
      <div className="career-result__tip">
        <HudIcon name="booster" size={32} />
        <p>
          <strong>{t("career.result.tip")}</strong>
          {t("career.result.tipBoosters")}
        </p>
        <button
          type="button"
          className="career-chip-button"
          onClick={() => go({ section: CareerSection.BOOSTERS.value })}
        >
          {t("career.result.packs")}
        </button>
      </div>
    );
  }
  if (lender && isNewDeck) {
    return (
      <div className="career-result__tip">
        <HudIcon name="decks" size={32} />
        <p>
          <strong>{t("career.result.tip")}</strong>
          {t("career.result.tipDeck", { name: lender.name })}
        </p>
        <button type="button" className="career-chip-button" onClick={() => tryDeck(careerLoanPrefix + lender.id)}>
          {t("career.result.useDeck")}
        </button>
      </div>
    );
  }
  return (
    <div className="career-result__tip">
      <HudIcon name="info" size={32} />
      <p>
        <strong>{t("career.result.tip")}</strong>
        {t(getRivalLineKey({ foeId: foe.id, moment: RivalMoment.HINT.value }))}
      </p>
    </div>
  );
}
