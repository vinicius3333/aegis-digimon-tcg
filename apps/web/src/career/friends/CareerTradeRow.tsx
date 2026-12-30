import type { CareerTrade } from "@aegis/shared/career/trades/CareerTradeContracts";
import type { ReactNode } from "react";
import { CareerFriendName } from "@/career/friends/CareerFriendName";
import { CareerTradeSlot } from "@/career/friends/CareerTradeSlot";
import { relativeTime } from "@/i18n/relativeTime";
import { useTranslation } from "@/i18n/useTranslation";

type Props = { trade: CareerTrade; children: ReactNode; onOpenCard: (printingId: string) => void };

export function CareerTradeRow({ trade, children, onOpenCard }: Props) {
  const { t, locale } = useTranslation();
  const { friend, givesId, receivesId, expiresAt } = trade;
  return (
    <li className="career-trade">
      <CareerFriendName friend={friend}>
        <small>{t("careerFriends.expires", { time: relativeTime({ at: expiresAt, locale }) })}</small>
      </CareerFriendName>
      <div className="career-options">
        <CareerTradeSlot
          label={t("careerFriends.trade.give")}
          printingId={givesId}
          onClick={() => onOpenCard(givesId)}
        />
        <CareerTradeSlot
          label={t("careerFriends.trade.receive")}
          printingId={receivesId}
          onClick={() => onOpenCard(receivesId)}
        />
      </div>
      <div className="career-trade__actions">{children}</div>
    </li>
  );
}
