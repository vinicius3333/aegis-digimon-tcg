import type { CareerTradeOffer, CareerTradeOptions } from "@aegis/shared/career/trades/CareerTradeContracts";
import type { Friend } from "@aegis/shared/friends/Friend";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { careerApi } from "@/career/careerApi";
import type { CareerTradeCard } from "@/career/friends/CareerTradeCard";
import { CareerTradePicker } from "@/career/friends/CareerTradePicker";
import { CareerTradeSlot } from "@/career/friends/CareerTradeSlot";
import { isEvenCareerTrade } from "@/career/friends/isEvenCareerTrade";
import { listCareerTradeCards } from "@/career/friends/listCareerTradeCards";
import { TradeSide } from "@/career/friends/TradeSide";
import { getCareerErrorKey } from "@/career/getCareerErrorKey";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerDialog } from "@/career/shell/CareerDialog";
import type { TranslationKey } from "@/i18n/translationTypes";
import { useTranslation } from "@/i18n/useTranslation";

const sides = Object.values(TradeSide);

type Pick = { side: TradeSide; card: CareerTradeCard };

type Props = {
  friend: Friend;
  busy: boolean;
  onOffer: (offer: CareerTradeOffer) => Promise<boolean>;
  onClose: () => void;
};

export function CareerTradeForm({ friend, busy, onOffer, onClose }: Props) {
  const { t } = useTranslation();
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
  const isAnswering = first !== undefined && first.side !== side;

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
  const shown = useMemo(() => {
    if (!cards) {
      return [];
    }
    const otherSide = side === TradeSide.GIVES.value ? TradeSide.RECEIVES.value : TradeSide.GIVES.value;
    const others = first && first.side !== side ? [first.card] : cards[otherSide];
    return cards[side].filter((card) => others.some((other) => isEvenCareerTrade({ card, other })));
  }, [cards, side, first]);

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
            hint={t(isAnswering ? "careerFriends.trade.sameValue" : "careerFriends.trade.hint")}
            cards={shown}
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
