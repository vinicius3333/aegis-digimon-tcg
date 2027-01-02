import { careerAreas } from "#shared/career/careerAreas";
import { getCareerPrize } from "#shared/career/getCareerPrize";
import { roguelikePrizes } from "#shared/roguelike/roguelikePrizes";
import { roguelikeRules } from "#shared/roguelike/roguelikeRules";
import type { RoguelikeRun } from "#shared/roguelike/RoguelikeRun";

type Params = { run: Pick<RoguelikeRun, "wins" | "fullGames">; victories: readonly string[] };

export function getRoguelikePrize({ run: { wins, fullGames }, victories }: Params) {
  const { byWins } = roguelikePrizes;
  const { repeatWins, packs } = byWins[Math.min(wins, byWins.length - 1)] ?? byWins[0];
  const { bits, data } = getBestRepeatWin(victories);
  const share = wins > 0 ? 1 : Math.min(1, fullGames / roguelikeRules.hearts);
  return {
    bits: Math.floor(bits * repeatWins * share),
    data: Math.floor(data * repeatWins * share),
    packs: share === 1 ? packs : 0,
  };
}

function getBestRepeatWin(victories: readonly string[]) {
  const foes = careerAreas.flatMap((area) => area.foes);
  const beaten = foes.filter(({ id }) => victories.includes(id));
  const prizes = (beaten.length > 0 ? beaten : foes.slice(0, 1)).map((foe) =>
    getCareerPrize({ foe, victories: [...victories, foe.id] }),
  );
  return { bits: Math.max(...prizes.map(({ bits }) => bits)), data: Math.max(...prizes.map(({ data }) => data)) };
}
