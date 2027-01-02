import { findCareerFoe } from "@aegis/shared/career/findCareerFoe";
import { ConnectionErrorCode } from "@aegis/shared/protocol/ConnectionErrorCode";
import type { CareerMatch } from "@/career/CareerMatch";
import type { Translate, TranslationKey } from "@/i18n/translationTypes";

const ROOM_NOT_FOUND = "room not found";

const joinDetails: Partial<Record<string, TranslationKey>> = {
  [ROOM_NOT_FOUND]: "careerBattle.error.notFound",
  [ConnectionErrorCode.ROOM_CODE_INVALID.value]: "careerBattle.error.notFound",
  [ConnectionErrorCode.ROOM_FULL.value]: "careerBattle.error.full",
  [ConnectionErrorCode.ROOM_SETTINGS_MISMATCH.value]: "careerBattle.error.settings",
  [ConnectionErrorCode.JOIN_REFUSED.value]: "careerBattle.error.refused",
};

const connectionDetails: Partial<Record<string, TranslationKey>> = {
  [ConnectionErrorCode.RECONNECT_FAILED.value]: "careerBattle.error.resume",
  [ConnectionErrorCode.SESSION_EXPIRED.value]: "careerBattle.error.resume",
  [ConnectionErrorCode.TOO_MANY_MESSAGES.value]: "careerBattle.error.busy",
};

type Params = {
  match: CareerMatch;
  error: string | undefined;
  hasBotFailed: boolean;
  isInviting: boolean;
  t: Translate;
};

type Words = { exit: string; cancel: string; title?: string; detail?: string };

export function getCareerPendingWords({ match, error, hasBotFailed, isInviting, t }: Params): Words {
  const exit = getExitText({ match, t });
  const cancel = match.isRoguelike ? t("roguelike.queue.cancel") : t("careerBattle.room.cancel");
  const { friendName } = match;
  if (isInviting && friendName) {
    return {
      exit,
      cancel,
      title: t("careerBattle.room.invited", { name: friendName }),
      detail: t("careerBattle.room.invitedDetail", { name: friendName }),
    };
  }
  const joinKey = hasBotFailed ? undefined : joinDetails[error ?? ""];
  if (joinKey) {
    return { exit, cancel, title: t("careerBattle.error.joinTitle"), detail: t(joinKey) };
  }
  const detailKey = hasBotFailed ? "careerBattle.error.rival" : connectionDetails[error ?? ""];
  return { exit, cancel, detail: detailKey && t(detailKey) };
}

function getExitText({ match, t }: Pick<Params, "match" | "t">): string {
  if (match.isRoguelike) {
    return t("roguelike.toArena");
  }
  const fight = findCareerFoe(match.foeId);
  return fight ? t("careerBattle.exit.rival", { name: fight.foe.name }) : t("careerPlayers.result.toFriends");
}
