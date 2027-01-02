import { CareerChallenge } from "@aegis/shared/career/CareerChallenge";
import type { HudIconName } from "@/career/shell/HudIconName";
import type { TranslationKey } from "@/i18n/translationTypes";

type CareerChallengeLabel = { icon: HudIconName; nameKey: TranslationKey; hintKey: TranslationKey };

export const careerChallengeLabels: Record<CareerChallenge, CareerChallengeLabel> = {
  [CareerChallenge.STARS.value]: {
    icon: "goal",
    nameKey: "careerPlayers.challenges.stars",
    hintKey: "careerPlayers.challenges.starsHint",
  },
  [CareerChallenge.COLLECTION.value]: {
    icon: "card",
    nameKey: "careerPlayers.challenges.collection",
    hintKey: "careerPlayers.challenges.collectionHint",
  },
  [CareerChallenge.PLAYER_WINS.value]: {
    icon: "trophy",
    nameKey: "careerPlayers.challenges.playerWins",
    hintKey: "careerPlayers.challenges.playerWinsHint",
  },
};
