import type { BotDifficulty } from "@aegis/shared/bot/BotDifficulty";
import { careerAreas } from "@aegis/shared/career/careerAreas";

type Params = { victories: readonly string[]; random: () => number };

type RoguelikeBot = { foeId: string; botDifficulty: BotDifficulty };

export function drawRoguelikeBot({ victories, random }: Params): RoguelikeBot {
  const beatenAreas = careerAreas.flatMap(({ foes, botDifficulty }) => {
    const beaten = foes.filter(({ id }) => victories.includes(id));
    return beaten.length > 0 ? [{ foes: beaten, botDifficulty }] : [];
  });
  const { foes, botDifficulty } = beatenAreas.at(-1) ?? careerAreas[0]!;
  const reachable = beatenAreas.length > 0 ? foes : foes.slice(0, 1);
  return { foeId: reachable[Math.floor(random() * reachable.length)]!.id, botDifficulty };
}
