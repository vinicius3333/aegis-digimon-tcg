import type { CareerTradeFriend } from "@aegis/shared/career/trades/CareerTradeContracts";
import { useContext } from "react";
import { CareerFriendName } from "@/career/friends/CareerFriendName";
import { groupCareerFriends } from "@/career/friends/groupCareerFriends";
import { CareerCommand } from "@/career/shell/CareerCommand";
import { useTranslation } from "@/i18n/useTranslation";
import { FriendPresence } from "@/social/FriendPresence";
import { SocialContext } from "@/social/SocialContext";

type AbsentParams = { title: string; reason: string; friends: readonly CareerTradeFriend[] };

type Props = { friends: readonly CareerTradeFriend[]; onInvite: (friend: CareerTradeFriend) => void };

export function CareerFriendList({ friends, onInvite }: Props) {
  const { t } = useTranslation();
  const { connected, friends: presences } = useContext(SocialContext);
  const { available, offline, newcomers } = groupCareerFriends({ friends, presences });

  function renderAbsent({ title, reason, friends: absent }: AbsentParams) {
    return absent.length > 0 ? (
      <section aria-label={title}>
        <h3>{title}</h3>
        <p>{reason}</p>
        <ul className="career-friends__absent">
          {absent.map((friend) => (
            <li key={friend.accountId}>
              <CareerFriendName friend={friend} />
            </li>
          ))}
        </ul>
      </section>
    ) : null;
  }

  return (
    <>
      <section aria-label={t("careerFriends.battle.invite")}>
        <h3>{t("careerFriends.battle.invite")}</h3>
        {connected ? null : <p role="status">{t("careerFriends.connecting")}</p>}
        {connected && available.length === 0 ? <p>{t("careerFriends.ready.empty")}</p> : null}
        {available.map(({ friend, status }) => (
          <CareerCommand key={friend.accountId} opensView disabled={!connected} onClick={() => onInvite(friend)}>
            <CareerFriendName friend={friend}>
              <FriendPresence status={status} />
            </CareerFriendName>
          </CareerCommand>
        ))}
      </section>
      {connected
        ? renderAbsent({ title: t("careerFriends.offline"), reason: t("careerFriends.offline.why"), friends: offline })
        : null}
      {renderAbsent({
        title: t("careerFriends.noCareer"),
        reason: t("careerFriends.noCareer.why"),
        friends: newcomers,
      })}
    </>
  );
}
