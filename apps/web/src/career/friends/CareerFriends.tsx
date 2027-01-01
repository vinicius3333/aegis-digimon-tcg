import type { CareerProfile } from "@aegis/shared/career/CareerContracts";
import type { CareerTrades } from "@aegis/shared/career/trades/CareerTradeContracts";
import { useCallback, useContext, useEffect, useState } from "react";
import { careerApi } from "@/career/careerApi";
import type { CareerRoute } from "@/career/CareerRoute";
import { CareerFriendBattle } from "@/career/friends/CareerFriendBattle";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import { careerFriendsScene } from "@/career/friends/careerFriendsScene";
import { CareerTradeBoard } from "@/career/friends/CareerTradeBoard";
import { FriendsDesk } from "@/career/friends/FriendsDesk";
import type { RunCareerTrade } from "@/career/friends/RunCareerTrade";
import { CareerPanelScene } from "@/career/shell/CareerPanelScene";
import { CareerTabs } from "@/career/shell/CareerTabs";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import type { RunCareerAction } from "@/career/useCareer";
import { useTranslation } from "@/i18n/useTranslation";
import { SocialContext } from "@/social/SocialContext";
import "@/career/friends/friends.css";

type Props = {
  code?: string;
  profile: CareerProfile;
  busy: boolean;
  run: RunCareerAction;
  onNotice: ShowCareerNotice;
  onNavigate: (route: CareerRoute) => void;
  onFriendGame: (game: CareerFriendGame) => void;
};

export function CareerFriends({ code, profile, busy, run, onNotice, onNavigate, onFriendGame }: Props) {
  const { t } = useTranslation();
  const { revision } = useContext(SocialContext);
  const [desk, setDesk] = useState<FriendsDesk | undefined>(code ? FriendsDesk.BATTLE.value : undefined);
  const [trades, setTrades] = useState<CareerTrades>();
  const [loadFailed, setLoadFailed] = useState(false);
  const { collection } = profile;
  const receivedCount = trades?.trades.filter(({ isIncoming }) => isIncoming).length ?? 0;
  const tradesLabel = t("careerFriends.trades");
  const currentDesk = desk ?? FriendsDesk.BATTLE.value;

  const load = useCallback(async () => {
    try {
      const next = await careerApi.loadTrades();
      const hasOffer = next.trades.some(({ isIncoming }) => isIncoming);
      setTrades(next);
      setLoadFailed(false);
      setDesk((chosen) => chosen ?? (hasOffer ? FriendsDesk.TRADES.value : FriendsDesk.BATTLE.value));
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, revision]);

  const trade: RunCareerTrade = async ({ action, notice }) => {
    const next = await run(async () => {
      const result = await action();
      setTrades(result.trades);
      return result.state;
    });
    if (next) {
      onNotice(notice);
    } else {
      void load();
    }
    return next !== undefined;
  };

  return (
    <CareerPanelScene floatingNotice image={careerFriendsScene} label={t("careerFriends.title")}>
      <CareerTabs
        label={t("careerFriends.title")}
        tabs={[
          { value: FriendsDesk.BATTLE.value, label: t("careerFriends.battle") },
          {
            value: FriendsDesk.TRADES.value,
            label: receivedCount > 0 ? `${tradesLabel} (${receivedCount})` : tradesLabel,
          },
        ]}
        value={currentDesk}
        onChange={setDesk}
      />
      {currentDesk === FriendsDesk.BATTLE.value ? (
        <CareerFriendBattle
          code={code}
          collection={collection}
          friends={trades?.friends}
          loadFailed={loadFailed}
          onReload={() => void load()}
          onNavigate={onNavigate}
          onFriendGame={onFriendGame}
        />
      ) : (
        <CareerTradeBoard
          trades={trades}
          loadFailed={loadFailed}
          collection={collection}
          busy={busy}
          onReload={() => void load()}
          onTrade={trade}
        />
      )}
    </CareerPanelScene>
  );
}
