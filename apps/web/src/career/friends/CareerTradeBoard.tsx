import type { CareerCollection } from "@aegis/shared/career/CareerContracts";
import { careerEconomy } from "@aegis/shared/career/careerEconomy";
import { getCareerBaseCardId } from "@aegis/shared/career/getCareerBaseCardId";
import type { CareerTrade, CareerTrades } from "@aegis/shared/career/trades/CareerTradeContracts";
import type { Friend } from "@aegis/shared/friends/Friend";
import { useState } from "react";
import { careerApi } from "@/career/careerApi";
import { CareerCardWindow } from "@/career/cards/CareerCardWindow";
import { CareerConfirmDialog } from "@/career/CareerConfirmDialog";
import { CareerAddFriend } from "@/career/friends/CareerAddFriend";
import { CareerFriendName } from "@/career/friends/CareerFriendName";
import { CareerFriendsLoading } from "@/career/friends/CareerFriendsLoading";
import { CareerTradeForm } from "@/career/friends/CareerTradeForm";
import { CareerTradeRow } from "@/career/friends/CareerTradeRow";
import type { RunCareerTrade } from "@/career/friends/RunCareerTrade";
import { CareerButton } from "@/career/shell/CareerButton";
import { CareerCommand } from "@/career/shell/CareerCommand";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import { useTranslation } from "@/i18n/useTranslation";

const { tradesPerDay, openTradesPerPlayer } = careerEconomy;

type Props = {
  trades: CareerTrades | undefined;
  loadFailed: boolean;
  collection: CareerCollection;
  busy: boolean;
  onReload: () => void;
  onTrade: RunCareerTrade;
};

export function CareerTradeBoard({ trades, loadFailed, collection, busy, onReload, onTrade }: Props) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [accepting, setAccepting] = useState<CareerTrade>();
  const [partner, setPartner] = useState<Friend>();
  const [openId, setOpenId] = useState<string>();

  if (!trades) {
    return <CareerFriendsLoading hasFailed={loadFailed} onReload={onReload} />;
  }
  if (trades.friends.length === 0) {
    return <CareerAddFriend reason={t("careerFriends.noFriends")} />;
  }

  const { tradesLeft } = trades;
  const received = trades.trades.filter(({ isIncoming }) => isIncoming);
  const sent = trades.trades.filter(({ isIncoming }) => !isIncoming);
  const friends = [...trades.friends].sort((a, b) => Number(b.hasCareer) - Number(a.hasCareer));
  const isFull = sent.length >= openTradesPerPlayer;
  const describe = (printingId: string) => `${getCardName(getCareerBaseCardId(printingId))} (${printingId})`;

  async function accept({ id, receivesId }: CareerTrade) {
    await onTrade({
      action: () => careerApi.acceptTrade(id),
      notice: t("careerFriends.trade.done", { card: describe(receivesId) }),
    });
    setAccepting(undefined);
  }

  return (
    <>
      <div className="career-desk__scroll career-friends">
        <p className="career-friends__left" data-tone={tradesLeft === 0 ? "warning" : undefined}>
          {t("careerFriends.tradesLeft", { count: tradesLeft, total: tradesPerDay })}
        </p>
        <section aria-label={t("careerFriends.received")}>
          <h3>{t("careerFriends.received")}</h3>
          {received.length === 0 ? <p>{t("careerFriends.received.empty")}</p> : null}
          <ul>
            {received.map((trade) => (
              <CareerTradeRow key={trade.id} trade={trade} onOpenCard={setOpenId}>
                <CareerButton
                  hasPopup
                  label={`${t("careerFriends.trade.accept")} · ${trade.friend.displayName}`}
                  disabled={busy || tradesLeft === 0}
                  onClick={() => setAccepting(trade)}
                >
                  {t("careerFriends.trade.accept")}
                </CareerButton>
                <CareerButton
                  label={`${t("careerFriends.trade.decline")} · ${trade.friend.displayName}`}
                  disabled={busy}
                  onClick={() =>
                    void onTrade({
                      action: () => careerApi.declineTrade(trade.id),
                      notice: t("careerFriends.trade.declined"),
                    })
                  }
                >
                  {t("careerFriends.trade.decline")}
                </CareerButton>
              </CareerTradeRow>
            ))}
          </ul>
        </section>
        {sent.length > 0 ? (
          <section aria-label={t("careerFriends.sent")}>
            <h3>{t("careerFriends.sent")}</h3>
            <ul>
              {sent.map((trade) => (
                <CareerTradeRow key={trade.id} trade={trade} onOpenCard={setOpenId}>
                  <CareerButton
                    label={`${t("careerFriends.trade.cancel")} · ${trade.friend.displayName}`}
                    disabled={busy}
                    onClick={() =>
                      void onTrade({
                        action: () => careerApi.cancelTrade(trade.id),
                        notice: t("careerFriends.trade.cancelled"),
                      })
                    }
                  >
                    {t("careerFriends.trade.cancel")}
                  </CareerButton>
                </CareerTradeRow>
              ))}
            </ul>
          </section>
        ) : null}
        <section aria-label={t("careerFriends.trade.new")}>
          <h3>{t("careerFriends.trade.new")}</h3>
          <p>
            {isFull
              ? t("careerFriends.trade.full", { count: openTradesPerPlayer })
              : t("careerFriends.trade.pickFriend")}
          </p>
          {friends.map((friend) => (
            <CareerCommand
              key={friend.accountId}
              value={friend.hasCareer ? undefined : t("careerFriends.noCareer")}
              opensView={friend.hasCareer}
              disabled={!friend.hasCareer || isFull || tradesLeft === 0}
              onClick={() => setPartner(friend)}
            >
              <CareerFriendName friend={friend} />
            </CareerCommand>
          ))}
        </section>
      </div>
      {accepting ? (
        <CareerConfirmDialog
          title={t("careerFriends.trade.with", { name: accepting.friend.displayName })}
          body={t("careerFriends.trade.confirm", {
            gives: describe(accepting.givesId),
            receives: describe(accepting.receivesId),
          })}
          confirmLabel={t("careerFriends.trade.confirmAction")}
          isConfirmMain
          busy={busy}
          onConfirm={() => void accept(accepting)}
          onClose={() => setAccepting(undefined)}
        />
      ) : null}
      {partner ? (
        <CareerTradeForm
          friend={partner}
          collection={collection}
          busy={busy}
          onOffer={(offer) =>
            onTrade({
              action: () => careerApi.offerTrade(offer),
              notice: t("careerFriends.trade.sent", { name: partner.displayName }),
            })
          }
          onClose={() => setPartner(undefined)}
        />
      ) : null}
      {openId ? (
        <CareerCardWindow
          cardId={getCareerBaseCardId(openId)}
          artId={openId}
          copies={collection.cards[getCareerBaseCardId(openId)] ?? 0}
          onClose={() => setOpenId(undefined)}
        />
      ) : null}
    </>
  );
}
