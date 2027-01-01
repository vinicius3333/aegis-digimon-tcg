import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import type { CareerTradeOffer, CareerTradeOptions } from "@aegis/shared/career/trades/CareerTradeContracts";
import type { Friend } from "@aegis/shared/friends/Friend";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { careerApi } from "@/career/careerApi";
import type { CareerTradeCard } from "@/career/friends/CareerTradeCard";
import { CareerTradePicker } from "@/career/friends/CareerTradePicker";
import { CareerTradeSlot } from "@/career/friends/CareerTradeSlot";
import { isEvenCareerTrade } from "@/career/friends/isEvenCareerTrade";
import { listCareerDeckNeeds } from "@/career/friends/listCareerDeckNeeds";
import { listCareerTradeCards } from "@/career/friends/listCareerTradeCards";
import { TradeSide } from "@/career/friends/TradeSide";
import { getCareerErrorKey } from "@/career/getCareerErrorKey";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerDialog } from "@/career/shell/CareerDialog";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

const sides = Object.values(TradeSide);

type Pick = { side: TradeSide; card: CareerTradeCard };

type Props = {
  friend: Friend;
  collection: CareerCollection;
  busy: boolean;
  onOffer: (offer: CareerTradeOffer) => Promise<boolean>;
  onClose: () => void;
};

export function CareerTradeForm({ friend, collection, busy, onOffer, onClose }: Props) {
  const { t, locale } = useTranslation();
  const getCardName = useTranslatedCardName();
  const { accountId: friendId, displayName: name } = friend;
  const slots = useRef<HTMLDivElement>(null);
  const [options, setOptions] = useState<CareerTradeOptions>();
  const [error, setError] = useState<TranslationKey>();
  const [side, setSide] = useState<TradeSide>(TradeSide.GIVES.value);
  const [picks, setPicks] = useState<readonly Pick[]>([]);
  const [first] = picks;
  const giving = picks.find((pick) => pick.side === TradeSide.GIVES.value)?.card;
  const receiving = picks.find((pick) => pick.side === TradeSide.RECEIVES.value)?.card;
  const picked = { gives: giving, receives: receiving };

  const load = useCallback(async () => {
    setError(undefined);
    try {
      const next = await careerApi.loadTradeOptions(friendId);
      setOptions(next);
      setPicks((current) => current.filter((pick) => next[pick.side][pick.card.printingId]));
    } catch (cause) {
      setError(getCareerErrorKey(cause));
    }
  }, [friendId]);

  useEffect(() => {
    void load();
  }, [load]);

  const cards = useMemo(
    () => options && { gives: listCareerTradeCards(options.gives), receives: listCareerTradeCards(options.receives) },
    [options],
  );
  const deckNeeds = useMemo(() => listCareerDeckNeeds({ collection }), [collection]);
  const answered = first && first.side !== side ? first.card : undefined;
  const [shown, blocked] = useMemo(() => {
    if (!cards) {
      return [[], []];
    }
    const otherSide = side === TradeSide.GIVES.value ? TradeSide.RECEIVES.value : TradeSide.GIVES.value;
    const others = answered ? [answered] : cards[otherSide];
    const isEven = (card: CareerTradeCard) => others.some((other) => isEvenCareerTrade({ card, other }));
    return [
      cards[side].filter(isEven),
      cards[side].filter((card) => !isEven(card) && card.printingId !== answered?.printingId),
    ];
  }, [cards, side, answered]);

  function pickCard(card: CareerTradeCard) {
    const pick = { side, card };
    setPicks(([current, answer]) => {
      if (current && current.side !== side) {
        return [current, pick];
      }
      return answer && isEvenCareerTrade({ card, other: answer.card }) ? [pick, answer] : [pick];
    });
  }

  function turnTo(value: TradeSide) {
    slots.current?.querySelector<HTMLButtonElement>('[aria-pressed="false"]')?.focus();
    setSide(value);
  }

  function getBlockedReason(): string {
    if (answered) {
      return t("careerFriends.trade.uneven", { value: answered.value.toLocaleString(locale) });
    }
    return side === TradeSide.GIVES.value
      ? t("careerFriends.trade.noMatchGive", { name })
      : t("careerFriends.trade.noMatchReceive");
  }

  function getBalance(): string {
    if (!first) {
      return t("careerFriends.trade.hint");
    }
    const value = first.card.value.toLocaleString(locale);
    return giving && receiving
      ? t("careerFriends.trade.fair", { value })
      : t("careerFriends.trade.needs", { card: getCardName(first.card.card.cardId), value });
  }

  async function send() {
    if (!giving || !receiving) {
      return;
    }
    if (await onOffer({ friendId, givesId: giving.printingId, receivesId: receiving.printingId })) {
      onClose();
      return;
    }
    await load();
  }

  const current = sides.find(({ value }) => value === side)!;
  const missing = picked[side] ? sides.find(({ value }) => !picked[value]) : undefined;

  return (
    <CareerDialog className="career-trade-form" title={t("careerFriends.trade.with", { name })} onClose={onClose}>
      {options ? (
        <>
          <div ref={slots} className="career-options" role="group" aria-label={t("careerFriends.trade.cards")}>
            {sides.map(({ value, labelKey }) => (
              <CareerTradeSlot
                key={value}
                label={t(labelKey)}
                printingId={picked[value]?.printingId}
                isCurrent={value === side}
                onClick={() => setSide(value)}
              />
            ))}
          </div>
          <CareerTradePicker
            key={side}
            label={t(current.labelKey)}
            balance={getBalance()}
            isFair={giving !== undefined && receiving !== undefined}
            cards={shown}
            blocked={blocked}
            blockedReason={getBlockedReason()}
            owned={collection.cards}
            deckNeeds={side === TradeSide.RECEIVES.value ? deckNeeds : undefined}
            selectedId={picked[side]?.printingId}
            onSelect={pickCard}
          />
          {missing ? (
            <CareerButton isMain onClick={() => turnTo(missing.value)}>
              {t("careerFriends.trade.next")}
            </CareerButton>
          ) : (
            <CareerButton isMain disabled={busy || !giving || !receiving} onClick={() => void send()}>
              {t("careerFriends.trade.send")}
            </CareerButton>
          )}
        </>
      ) : (
        <>
          <p className="career-desk__text" role="status">
            {t(error ?? "common.loading")}
          </p>
          {error ? (
            <CareerButton isMain onClick={() => void load()}>
              {t("career.retry")}
            </CareerButton>
          ) : null}
        </>
      )}
    </CareerDialog>
  );
}
