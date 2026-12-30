import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";
import { AccountApiError } from "@/account/client";
import type { TranslationKey } from "@/i18n/translationTypes";

const errorKeys: Partial<Record<string, TranslationKey>> = {
  [CareerErrorCode.NOT_ENOUGH_BITS.value]: "career.error.notEnoughBits",
  [CareerErrorCode.NOT_ENOUGH_DATA.value]: "career.error.notEnoughData",
  [CareerErrorCode.LOCKED.value]: "career.error.locked",
  [CareerErrorCode.NO_PACKS.value]: "career.error.noPacks",
  [CareerErrorCode.COLLECTION_CHANGED.value]: "career.error.collectionChanged",
  [CareerErrorCode.NO_CARDS.value]: "career.error.noCards",
  [CareerErrorCode.DECK_LIMIT.value]: "career.error.deckLimit",
  [CareerErrorCode.ALREADY_OWNED.value]: "career.error.alreadyOwned",
  [CareerErrorCode.NOT_JOINED.value]: "career.error.notJoined",
  [CareerErrorCode.NOT_FRIENDS.value]: "careerFriends.error.notFriends",
  [CareerErrorCode.TRADE_CLOSED.value]: "careerFriends.error.tradeClosed",
  [CareerErrorCode.TRADE_LIMIT.value]: "careerFriends.error.tradeLimit",
};

export function getCareerErrorKey(error: unknown): TranslationKey {
  const code = error instanceof AccountApiError ? error.code : undefined;
  return (code ? errorKeys[code] : undefined) ?? "career.error.generic";
}
