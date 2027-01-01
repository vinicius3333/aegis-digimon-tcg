import { isDigimonWorldAvatarId } from "@aegis/shared/account/avatars";
import { botPersonaById } from "@aegis/shared/bot/personas/botPersonaById";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { MatchStake } from "@aegis/shared/roguelike/MatchStake";
import type { Perk } from "@aegis/shared/roguelike/Perk";
import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { BotPortrait } from "@/bot/personas/BotPortrait";
import { CareerAvatar } from "@/career/CareerAvatar";
import { CareerBonusStar } from "@/career/CareerBonusStar";
import type { CareerMatch } from "@/career/CareerMatch";
import { getCareerGoalText } from "@/career/getCareerGoalText";
import { getCareerStageNumber } from "@/career/getCareerStageNumber";
import { getCareerSceneStyle } from "@/career/shell/getCareerSceneStyle";
import { getCareerStandeePath } from "@/career/standee/getCareerStandeePath";
import { HudIcon } from "@/career/shell/HudIcon";
import { getRivalLineKey } from "@/career/talk/getRivalLineKey";
import { RivalMoment } from "@/career/talk/RivalMoment";
import { useDarkMode } from "@/design/darkMode";
import { getCareerMatchScene } from "@/game/career/getCareerMatchScene";
import { useIntroSkip } from "@/game/career/useIntroSkip";
import type { MatchIntroPlayer } from "@/game/overlay/match/MatchIntroOverlay";
import { MATCH_INTRO_LEAVE_MS } from "@/game/screen/hooks/useMatchIntro";
import type { PerkMatch } from "@/game/perks/PerkMatch";
import { usePerkWords } from "@/game/perks/usePerkWords";
import type { Translate, TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";
import "@/game/career/careerMatchIntro.css";

const stakeKeys: Partial<Record<MatchStake, TranslationKey>> = {
  [MatchStake.BOT.value]: "roguelike.stake.bot",
  [MatchStake.NONE.value]: "roguelike.stake.none",
};

type Props = {
  match: CareerMatch;
  perkMatch?: PerkMatch;
  viewer: MatchIntroPlayer;
  opponent: MatchIntroPlayer | undefined;
  leaving: boolean;
  onSkip: () => void;
};

export function CareerMatchIntro({ match, perkMatch, viewer, opponent, leaving, onSkip }: Props) {
  const { t } = useTranslation();
  const isDark = useDarkMode();
  const fight = findCareerFoe(match.foeId);
  const heading = getCareerIntroHeading({ match, t });
  const rivalName = fight?.foe.name ?? opponent?.name;
  const line = fight && t(getRivalLineKey({ foeId: fight.foe.id, moment: RivalMoment.INTRO.value }));
  const stakeKey = perkMatch && stakeKeys[perkMatch.stake];

  useIntroSkip(onSkip);

  const style = {
    ...getCareerSceneStyle({ image: getCareerMatchScene({ match }), isDark }),
    "--intro-leave": `${MATCH_INTRO_LEAVE_MS}ms`,
  } as CSSProperties;

  return createPortal(
    <div
      className="career-match-intro"
      data-leaving={leaving || undefined}
      data-testid="career-match-intro"
      style={style}
      onClick={onSkip}
    >
      <div className="career-match-intro__scene" aria-hidden="true" />
      <p className="aegis-sr-only" role="status">
        {`${heading.tag}. ${heading.title}. `}
        {rivalName ? t("matchIntro.label", { you: viewer.name, opponent: rivalName }) : null}
        {line ? `. ${line}` : null}
      </p>
      <p className="career-match-intro__heading" aria-hidden="true">
        <b>{heading.tag}</b>
        {heading.title}
      </p>
      <div className="career-match-intro__side" data-side="player" aria-hidden="true">
        <CareerIntroCard player={viewer} />
        <strong>{viewer.name}</strong>
        {perkMatch?.viewer.length ? <CareerIntroPerks perks={perkMatch.viewer} /> : null}
      </div>
      <span className="career-match-intro__versus" aria-hidden="true">
        VS
      </span>
      <div className="career-match-intro__side" data-side="rival" aria-hidden="true">
        {line ? <p className="career-match-intro__line">{line}</p> : null}
        {fight ? (
          <img src={getCareerStandeePath(fight.foe.name)} alt="" draggable={false} />
        ) : (
          <CareerIntroCard player={opponent} />
        )}
        <strong>
          {rivalName ?? "?"}
          {fight?.foe.boss ? <small>{t("career.foe.boss")}</small> : null}
        </strong>
        {perkMatch?.rival.length ? <CareerIntroPerks perks={perkMatch.rival} /> : null}
      </div>
      {fight ? (
        <p className="career-match-intro__goal">
          <CareerBonusStar isDone size={30} />
          <span>
            <b>{t("careerBattle.goal.title")}</b> {getCareerGoalText({ goal: fight.foe.goal, t })}
          </span>
        </p>
      ) : null}
      {stakeKey ? (
        <p className="career-match-intro__goal">
          <span>{t(stakeKey, { count: careerEconomy.paidMatchesPerPair })}</span>
        </p>
      ) : null}
      <button type="button" className="career-match-intro__skip" onClick={onSkip}>
        {t("matchIntro.skip")}
      </button>
    </div>,
    document.body,
  );
}

type PerksProps = { perks: readonly Perk[] };

function CareerIntroPerks({ perks }: PerksProps) {
  const getPerkWords = usePerkWords();
  return (
    <span className="career-match-intro__perks">
      {perks.map((perk) => (
        <span key={perk}>
          <HudIcon name={`perk-${perk}`} size={48} />
          <b>{getPerkWords(perk).name}</b>
        </span>
      ))}
    </span>
  );
}

type CardProps = { player: MatchIntroPlayer | undefined };

function CareerIntroCard({ player }: CardProps) {
  const persona = botPersonaById(player?.botPersonaId);
  return (
    <span className="career-match-intro__card">
      {persona ? <BotPortrait persona={persona} size={64} /> : null}
      {player && !persona ? (
        <CareerAvatar
          name={player.name}
          avatarId={isDigimonWorldAvatarId(player.avatarId) ? player.avatarId : undefined}
          avatarUrl={player.avatarUrl}
          size={256}
        />
      ) : null}
    </span>
  );
}

type HeadingParams = { match: CareerMatch; t: Translate };

function getCareerIntroHeading({ match, t }: HeadingParams) {
  const fight = findCareerFoe(match.foeId);
  if (fight) {
    return { tag: getCareerStageNumber(fight), title: fight.region.name };
  }
  if (match.isRoguelike) {
    return { tag: t("career.tab.roguelike"), title: t("careerBattle.intro.found") };
  }
  return { tag: t("careerFriends.title"), title: t("careerBattle.intro.friends") };
}
