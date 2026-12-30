import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { CareerLeagueBand } from "@aegis/shared/career/CareerLeagueBand";
import { CareerScope } from "@aegis/shared/career/CareerScope";
import type { CareerTradeFriend } from "@aegis/shared/career/trades/CareerTradeContracts";
import { useContext, useState, type FormEvent } from "react";
import { careerDeckPreference } from "@/career/careerDeckPreference";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerDeckControl } from "@/career/decks/CareerDeckControl";
import { CareerDeckMenu } from "@/career/decks/CareerDeckMenu";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import { CareerFriendName } from "@/career/friends/CareerFriendName";
import { getCareerDeckProblemText } from "@/career/getCareerDeckProblemText";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerCommand } from "@/career/shell/CareerCommand";
import { Field } from "@/design/primitives";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";
import { SocialContext } from "@/social/SocialContext";

const SCOPE = CareerScope.JOURNEY.value;
const CODE_LENGTH = 6;
const { friendWinBits, friendLossBits, leagueRatedGamesPerPair, lossMinimumTurns } = careerEconomy;

type Props = {
  code?: string;
  collection: CareerCollection;
  friends: readonly CareerTradeFriend[];
  onNavigate: (route: CareerRoute) => void;
  onFriendGame: (game: CareerFriendGame) => void;
};

export function CareerFriendBattle({ code = "", collection, friends, onNavigate, onFriendGame }: Props) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const social = useContext(SocialContext);
  const [preferredId, setPreferredId] = useState(() => careerDeckPreference.read(SCOPE));
  const [isChoosing, setIsChoosing] = useState(false);
  const [roomCode, setRoomCode] = useState(() => cleanCode(code));
  const format = CareerLeagueBand.STANDARD.value;
  const decks = collection.decks.filter(
    (entry) => !getCareerDeckProblemText({ deck: entry, owned: collection.cards, format, t, getCardName }),
  );
  const deck = decks.find(({ id }) => id === preferredId) ?? decks[0];
  const openDecks = () => onNavigate({ section: CareerSection.DECKS.value });

  if (!deck) {
    return (
      <>
        <p className="career-desk__text">{t("careerFriends.noDeck")}</p>
        <CareerButton isMain onClick={openDecks}>
          {t("career.decks.title")}
        </CareerButton>
      </>
    );
  }

  const { id: deckId } = deck;
  const isCodeReady = roomCode.length === CODE_LENGTH;
  const available = friends.filter(
    ({ accountId, hasCareer }) =>
      hasCareer && social.friends.some((entry) => entry.accountId === accountId && entry.status),
  );

  function chooseDeck(id: string) {
    careerDeckPreference.save({ scope: SCOPE, deckId: id });
    setPreferredId(id);
    setIsChoosing(false);
  }

  function join() {
    if (isCodeReady) {
      onFriendGame({ deckId, roomCode });
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    join();
  }

  return (
    <>
      <div className="career-desk__scroll career-friends">
        <CareerDeckControl
          name={deck.name}
          cardId={getCareerAceCardId({ cardIds: deck.mainDeck })}
          onChange={() => setIsChoosing(true)}
        />
        <p>
          {t("careerFriends.battle.rewards", {
            win: friendWinBits.toLocaleString(locale),
            loss: friendLossBits.toLocaleString(locale),
            turn: lossMinimumTurns,
          })}{" "}
          {t("careerFriends.battle.limit", { count: leagueRatedGamesPerPair })}
        </p>
        <form className="career-friends__join" onSubmit={handleSubmit}>
          <Field
            label={t("lobby.roomCodePlaceholder")}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={CODE_LENGTH}
            value={roomCode}
            onChange={(event) => setRoomCode(cleanCode(event.target.value))}
          />
          <CareerButton isMain={isCodeReady} disabled={!isCodeReady} onClick={join}>
            {t("lobby.joinRoom")}
          </CareerButton>
        </form>
        {available.length > 0 ? (
          <section aria-label={t("careerFriends.battle.invite")}>
            <h3>{t("careerFriends.battle.invite")}</h3>
            {available.map((friend) => (
              <CareerCommand
                key={friend.accountId}
                opensView
                disabled={!social.connected}
                onClick={() => onFriendGame({ deckId, friend })}
              >
                <CareerFriendName friend={friend} />
              </CareerCommand>
            ))}
          </section>
        ) : null}
      </div>
      <CareerButton isMain={!isCodeReady} onClick={() => onFriendGame({ deckId })}>
        {t("lobby.createRoom")}
      </CareerButton>
      {isChoosing ? (
        <CareerDeckMenu
          groups={[{ title: t("career.deck.own"), entries: decks }]}
          value={deckId}
          onChoose={chooseDeck}
          onManage={openDecks}
          onClose={() => setIsChoosing(false)}
        />
      ) : null}
    </>
  );
}

function cleanCode(text: string): string {
  return text
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, CODE_LENGTH);
}
