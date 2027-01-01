import { SocialStatus } from "@aegis/shared/social/SocialStatus";
import { expect, it } from "vitest";
import { groupCareerFriends } from "@/career/friends/groupCareerFriends";

const createFriend = (accountId: string, hasCareer: boolean) => ({
  accountId,
  displayName: accountId,
  avatarId: null,
  avatarUrl: null,
  since: 0,
  hasCareer,
});
const online = createFriend("online", true);
const playing = createFriend("playing", true);
const away = createFriend("away", true);
const unknown = createFriend("unknown", true);
const newcomer = createFriend("newcomer", false);

it("offers a battle only to friends who are connected and have started the Career", () => {
  const presences = [
    { accountId: "online", status: SocialStatus.ONLINE.value },
    { accountId: "playing", status: SocialStatus.IN_MATCH.value },
    { accountId: "away", status: null },
    { accountId: "newcomer", status: SocialStatus.ONLINE.value },
  ];
  expect(groupCareerFriends({ friends: [online, newcomer, away, playing, unknown], presences })).toEqual({
    available: [
      { friend: online, status: "online" },
      { friend: playing, status: "in_match" },
    ],
    offline: [away, unknown],
    newcomers: [newcomer],
  });
});
