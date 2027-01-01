import type { CareerBattleReward, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { findNextCareerFoe } from "@/career/findNextCareerFoe";
import { CareerButton } from "@/career/shell/CareerButton";
import { moveMenuFocus } from "@/career/shell/moveMenuFocus";
import { useTranslation } from "@/i18n/useTranslation";

type Props = {
  reward: CareerBattleReward;
  profile: CareerProfile;
  isPicking?: boolean;
  onNavigate: (route: CareerRoute) => void;
};

export function CareerResultCommands({ reward, profile, isPicking = false, onNavigate }: Props) {
  const { t } = useTranslation();
  const { foeId, won, firstWin, packs } = reward;
  const next = won ? findNextCareerFoe({ victories: profile.victories }) : undefined;
  const isJourneyOver = won && !next;
  const packIds = Object.keys(packs);
  const deckId = careerDeckPreference.read();
  const ownDeckId = profile.collection.decks.find(({ id }) => id === deckId)?.id;
  const rematch = () => onNavigate({ section: CareerSection.FIGHT.value, id: foeId });
  return (
    <div className="career-result__commands" onKeyDown={moveMenuFocus}>
      {next ? (
        <CareerButton
          isMain={!isPicking}
          onClick={() => onNavigate({ section: CareerSection.FIGHT.value, id: next.foe.id })}
        >
          {t("career.result.nextRival", { name: next.foe.name })}
        </CareerButton>
      ) : null}
      {isJourneyOver ? (
        <CareerButton isMain={!isPicking} onClick={() => onNavigate({ section: CareerSection.ROGUELIKE.value })}>
          {t("career.home.arenaPlay")}
        </CareerButton>
      ) : null}
      {firstWin ? null : (
        <CareerButton isMain={!won} onClick={rematch}>
          {t("career.fight.rematch")}
        </CareerButton>
      )}
      {won ? null : (
        <CareerButton onClick={() => onNavigate({ section: CareerSection.DECKS.value, id: ownDeckId })}>
          {t("career.deck.edit")}
        </CareerButton>
      )}
      {packIds.length > 0 ? (
        <CareerButton
          icon="booster"
          packIds={packIds}
          onClick={() => onNavigate({ section: CareerSection.BOOSTERS.value })}
        >
          {t("career.result.packs")}
        </CareerButton>
      ) : null}
      <CareerButton icon="home" onClick={() => onNavigate({ section: CareerSection.CITY.value })}>
        {t("career.tab.city")}
      </CareerButton>
    </div>
  );
}
