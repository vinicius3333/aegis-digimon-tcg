import type { CareerTradeFriend } from "@aegis/shared/career/trades/CareerTradeContracts";
import type { SocialPresence } from "@aegis/shared/social/SocialPresence";
import type { SocialStatus } from "@aegis/shared/social/SocialStatus";

type AvailableFriend = { friend: CareerTradeFriend; status: SocialStatus };

type CareerFriendGroups = {
  available: AvailableFriend[];
  offline: CareerTradeFriend[];
  newcomers: CareerTradeFriend[];
};

type Params = { friends: readonly CareerTradeFriend[]; presences: readonly SocialPresence[] };

export function groupCareerFriends({ friends, presences }: Params): CareerFriendGroups {
  const statuses = new Map(presences.map(({ accountId, status }) => [accountId, status]));
  const groups: CareerFriendGroups = { available: [], offline: [], newcomers: [] };
  for (const friend of friends) {
    const status = statuses.get(friend.accountId);
    if (!friend.hasCareer) {
      groups.newcomers.push(friend);
    } else if (status) {
      groups.available.push({ friend, status });
    } else {
      groups.offline.push(friend);
    }
  }
  return groups;
}
