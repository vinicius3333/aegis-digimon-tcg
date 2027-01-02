import type { BotDifficulty } from "@aegis/shared/bot/BotDifficulty";
import { careerAreas } from "@aegis/shared/career/careerAreas";

type Params = { victories: readonly string[]; random: () => number };

type RoguelikeBot = { foeId: string; botDifficulty: BotDifficulty };

const recentAreaCount = 3;

export function drawRoguelikeBot({ victories, random }: Params): RoguelikeBot {
  const reachable = [careerAreas[0]!.foes[0]!.id, ...victories];
  const recentAreas = careerAreas
    .map(({ foes, botDifficulty }) => ({ foes: foes.filter(({ id }) => reachable.includes(id)), botDifficulty }))
    .filter(({ foes }) => foes.length > 0)
    .slice(-recentAreaCount);
  const { foes, botDifficulty } = recentAreas[Math.floor(random() * recentAreas.length)]!;
  return { foeId: foes[Math.floor(random() * foes.length)]!.id, botDifficulty };
}
