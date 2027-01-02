import type { TranslationKey } from "@/i18n/translationTypes";
import { CloudAuthError, CloudRequestError } from "@/replays/cloud/provider";
import { ReplayFileError } from "@/replays/files";

export function getCloudErrorKey(cause: unknown): TranslationKey {
  if (cause instanceof ReplayFileError) {
    return `replay.error.${cause.code}`;
  }
  if (cause instanceof CloudAuthError) {
    return "replay.drive.authFailed";
  }
  if (cause instanceof CloudRequestError && cause.status === 404) {
    return "replay.driveMissing";
  }
  return "replay.drive.error";
}
