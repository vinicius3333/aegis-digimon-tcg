import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerPrizeProducts } from "@aegis/shared/career/getCareerPrizeProducts";
import type { CareerDailyRival, CareerProfile } from "@aegis/shared/career/CareerContracts";
import { careerLoanPrefix } from "@aegis/shared/career/careerLoanPrefix";
import type { CareerFoe, CareerRegion } from "@aegis/shared/career/CareerRegion";
import { getCareerFoeAccess } from "@aegis/shared/career/getCareerFoeAccess";
import { useEffect, useRef, useState } from "react";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import { careerLastRivalPreference } from "@/career/careerLastRivalPreference";
import type { CareerRivalMatch } from "@/career/CareerRivalMatch";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerDeckControl } from "@/career/decks/CareerDeckControl";
import { CareerDeckMenu } from "@/career/decks/CareerDeckMenu";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { CareerFoeDeckView } from "@/career/deckView/CareerFoeDeckView";
import { CareerFightPerk } from "@/career/fight/CareerFightPerk";
import { getCareerFightLockText } from "@/career/fight/getCareerFightLockText";
import { getCareerPrize } from "@aegis/shared/career/getCareerPrize";
import { listCareerLenders } from "@/career/fight/listCareerLenders";
import { getCareerDeckProblemText } from "@/career/getCareerDeckProblemText";
import { getCareerGoalText } from "@/career/getCareerGoalText";
import { getCareerRuleText } from "@/career/getCareerRuleText";
import { getCareerRegionScene } from "@/career/getCareerRegionScene";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import { playBattleWipe } from "@/career/fight/playBattleWipe";
import { careerFoeArts } from "@/career/journey/trail/careerFoeArts";
import { careerFoeCards } from "@/career/journey/trail/careerFoeCards";
import { getCareerFoeColor } from "@/career/portrait/getCareerFoeColor";
import { CareerLoot } from "@/career/result/CareerLoot";
import { CareerRivalStage } from "@/career/rivalStage/CareerRivalStage";
import { useStandeeRoom } from "@/career/rivalStage/useStandeeRoom";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerNameplate } from "@/career/shell/CareerNameplate";
import { CareerScene } from "@/career/shell/CareerScene";
import { HudIcon } from "@/career/shell/HudIcon";
import { lockedStandee } from "@/career/standee/lockedStandee";
import { getRivalLineKey } from "@/career/talk/getRivalLineKey";
import { RivalMoment } from "@/career/talk/RivalMoment";
import { playSound } from "@/design/sound";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import "@/career/fight/fight.css";

const VERSUS_MS = 420;

type Props = {
  region: CareerRegion;
  foe: CareerFoe;
  profile: CareerProfile;
  daily?: CareerDailyRival;
  onNavigate: (route: CareerRoute) => void;
  onFight: (match: CareerRivalMatch) => void;
};

export function CareerFight({ region, foe, profile, daily, onNavigate, onFight }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const { victories, goals, collection } = profile;
  const [isChoosing, setIsChoosing] = useState(false);
  const [isShowingRivalDeck, setIsShowingRivalDeck] = useState(false);
  const [preferredId, setPreferredId] = useState(careerDeckPreference.read);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const hasStandeeRoom = useStandeeRoom({ stage });
  const lenders = listCareerLenders({ region, victories });
  const loans = lenders.map(({ id, name }) => ({
    id: careerLoanPrefix + id,
    name: t("career.deck.of", { name }),
    mainDeck: [careerFoeCards[id] ?? ""],
    artId: careerFoeArts[id],
  }));
  const decks = [...collection.decks, ...loans];
  const deck = decks.find(({ id }) => id === preferredId) ?? decks[0];
  const ownDeck = collection.decks.find(({ id }) => id === deck?.id);
  const isBeaten = victories.includes(foe.id);
  const prizeProducts = getCareerPrizeProducts({ victories });
  const lockText = getCareerFightLockText({
    access: getCareerFoeAccess({ foeId: foe.id, victories }),
    region,
    victories,
    t,
  });
  const canFight = lockText === undefined;
  const rivalColor = getCareerFoeColor({ foe });
  const rule = getCareerRuleText({ foe, t });
  const anomaly = daily?.anomaly ?? foe.anomaly;
  const claimed = (
    <span className="career-badge" data-tone="good">
      <HudIcon name="check" size={18} />
      {t("career.fight.claimed")}
    </span>
  );
  const problem = ownDeck
    ? getCareerDeckProblemText({ deck: ownDeck, owned: collection.cards, format: region.format, t, getCardName })
    : undefined;

  useEffect(() => {
    if (!canFight) {
      return undefined;
    }
    const timer = window.setTimeout(() => playSound("impact"), VERSUS_MS);
    return () => window.clearTimeout(timer);
  }, [canFight]);

  function chooseDeck(id: string) {
    careerDeckPreference.save(id);
    setPreferredId(id);
    setIsChoosing(false);
  }

  const editDeck = ownDeck && (() => onNavigate({ section: CareerSection.DECKS.value, id: ownDeck.id }));

  return (
    <CareerScene className="career-fight" image={getCareerRegionScene({ region })}>
      <CareerRivalStage
        ref={stage}
        regionId={region.id}
        name={lockText && !isBeaten ? lockedStandee : foe.name}
        hasRoom={hasStandeeRoom}
        color={rivalColor}
      />
      <div ref={panel} className="career-fight__panel">
        <CareerNameplate id="career-fight-title" foe={foe} code={getCareerStageNumber({ region, foe })} />
        <section className="career-window career-fight__rival" aria-labelledby="career-fight-title">
          <div className="career-fight__scout">
            <p>{t(getRivalLineKey({ foeId: foe.id, moment: RivalMoment.HINT.value }))}</p>
            <button
              type="button"
              className="career-chip-button"
              data-pad="details"
              aria-haspopup="dialog"
              onClick={() => {
                playSound("nav");
                setIsShowingRivalDeck(true);
              }}
            >
              {t("career.fight.rivalDeck")}
            </button>
          </div>
          <dl>
            {daily ? (
              <div>
                <dt>{t("career.daily.title")}</dt>
                <dd>
                  {daily.isPaid ? (
                    claimed
                  ) : (
                    <CareerLoot productIds={prizeProducts} bits={0} packs={careerEconomy.dailyPacks} />
                  )}
                </dd>
              </div>
            ) : null}
            <div>
              <dt>{isBeaten ? t("career.fight.rematch") : t("career.fight.firstWin")}</dt>
              <dd>
                <CareerLoot productIds={prizeProducts} {...getCareerPrize({ foe, victories })} />
              </dd>
            </div>
            <div data-bonus data-open={!goals.includes(foe.id) || undefined}>
              <dt>
                <CareerBonusStar isDone={goals.includes(foe.id)} size={32} />
                <span>{t("career.fight.bonus")}</span>
              </dt>
              <dd>
                <span className="career-fight__goal">{getCareerGoalText({ goal: foe.goal, t })}</span>
                {goals.includes(foe.id) ? (
                  claimed
                ) : (
                  <CareerLoot productIds={prizeProducts} bits={0} packs={careerEconomy.goalPacks} />
                )}
              </dd>
            </div>
          </dl>
          {rule || foe.perk || anomaly ? (
            <div className="career-fight__traits">
              {rule ? (
                <p className="career-fight__rule">
                  <HudIcon name="alert" size={24} />
                  {rule}
                </p>
              ) : null}
              {foe.perk ? <CareerFightPerk perk={foe.perk} ownerName={foe.name} /> : null}
              {anomaly ? <CareerFightPerk perk={anomaly} /> : null}
            </div>
          ) : null}
        </section>
        {lockText ? (
          <div className="career-window career-fight__lock">
            <p>
              <HudIcon name="lock" size={24} />
              {lockText}
            </p>
            <CareerButton isMain onClick={() => onNavigate({ section: CareerSection.JOURNEY.value })}>
              {t("career.service.toJourney")}
            </CareerButton>
          </div>
        ) : (
          <>
            <span className="career-versus" aria-hidden="true">
              VS
            </span>
            <CareerDeckControl
              name={deck?.name ?? t("common.none")}
              cardId={deck && getCareerAceCardId({ cardIds: deck.mainDeck })}
              artId={loans.find(({ id }) => id === deck?.id)?.artId}
              problem={problem}
              onChange={() => setIsChoosing(true)}
            />
            <CareerButton
              isMain
              disabled={problem !== undefined || !deck}
              onClick={() => {
                if (deck) {
                  careerLastRivalPreference.save(foe.id);
                  playBattleWipe({
                    rivalName: foe.name,
                    rivalColor,
                    playerCard: panel.current?.querySelector(".career-deck-control > .career-card-face"),
                  });
                  onFight({ foeId: foe.id, deckId: deck.id, dailyAnomaly: daily?.anomaly });
                }
              }}
            >
              {isBeaten ? t("career.fight.rematch") : t("career.fight.start")}
            </CareerButton>
          </>
        )}
      </div>
      {isShowingRivalDeck ? (
        <CareerFoeDeckView foe={foe} region={region} onClose={() => setIsShowingRivalDeck(false)} />
      ) : null}
      {isChoosing ? (
        <CareerDeckMenu
          groups={[
            { title: t("career.deck.own"), entries: collection.decks },
            { title: t("career.deck.borrowed"), entries: loans },
          ]}
          value={deck?.id ?? ""}
          onChoose={chooseDeck}
          onEdit={editDeck}
          onManage={() => onNavigate({ section: CareerSection.DECKS.value })}
          onClose={() => setIsChoosing(false)}
        />
      ) : null}
    </CareerScene>
  );
}
