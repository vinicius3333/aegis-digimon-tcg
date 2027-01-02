import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import type { CareerTradeFriend } from "@aegis/shared/career/trades/CareerTradeContracts";
import { useState, type FormEvent } from "react";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";
import { CareerDeckControl } from "@/career/decks/CareerDeckControl";
import { CareerDeckMenu } from "@/career/decks/CareerDeckMenu";
import { getCareerAceCardId } from "@/career/decks/getCareerAceCardId";
import { useOpenCareerDecks } from "@/career/decks/useOpenCareerDecks";
import { CareerAddFriend } from "@/career/friends/CareerAddFriend";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import { CareerFriendList } from "@/career/friends/CareerFriendList";
import { CareerFriendsLoading } from "@/career/friends/CareerFriendsLoading";
import { CareerButton } from "@/career/shell/CareerButton";
import { Field } from "@/design/primitives";
import { useTranslation } from "@/i18n/useTranslation";

const CODE_LENGTH = 6;
const { friendWinBits, friendLossBits, paidMatchesPerPair, lossMinimumTurns } = careerEconomy;

type Props = {
  code?: string;
  collection: CareerCollection;
  friends: readonly CareerTradeFriend[] | undefined;
  loadFailed: boolean;
  onReload: () => void;
  onNavigate: (route: CareerRoute) => void;
  onFriendGame: (game: CareerFriendGame) => void;
};

export function CareerFriendBattle({
  code = "",
  collection,
  friends,
  loadFailed,
  onReload,
  onNavigate,
  onFriendGame,
}: Props) {
  const { t, locale } = useTranslation();
  const { decks, deck, chooseDeck } = useOpenCareerDecks({ collection });
  const [isChoosing, setIsChoosing] = useState(false);
  const [roomCode, setRoomCode] = useState(() => cleanCode(code));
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

  function join() {
    if (isCodeReady) {
      onFriendGame({ deckId, roomCode });
    }
  }

  function renderFriends() {
    if (!friends) {
      return <CareerFriendsLoading hasFailed={loadFailed} onReload={onReload} />;
    }
    if (friends.length === 0) {
      return <CareerAddFriend reason={t("careerFriends.battle.noFriends")} />;
    }
    return <CareerFriendList friends={friends} onInvite={(friend) => onFriendGame({ deckId, friend })} />;
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    join();
  }

  return (
    <>
      <div className="career-desk__scroll career-friends career-friends--battle">
        <div className="career-friends">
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
            {t("careerFriends.battle.limit", { count: paidMatchesPerPair })}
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
        </div>
        <div className="career-friends">{renderFriends()}</div>
      </div>
      <CareerButton isMain={!isCodeReady} onClick={() => onFriendGame({ deckId })}>
        {t("lobby.createRoom")}
      </CareerButton>
      {isChoosing ? (
        <CareerDeckMenu
          groups={[{ title: t("career.deck.own"), entries: decks }]}
          value={deckId}
          onChoose={(id) => {
            chooseDeck(id);
            setIsChoosing(false);
          }}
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
