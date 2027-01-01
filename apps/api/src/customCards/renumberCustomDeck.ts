import type { CustomDeckContents } from "@aegis/shared/customCards/CustomDeckContracts";
import { formatCustomDeckEntry } from "@aegis/shared/customCards/formatCustomDeckEntry";
import type { CustomCardMoves } from "#api/customCards/CustomCardMoves";

type Cards = Pick<CustomDeckContents, "mainDeck" | "eggDeck">;
type Params = { deck: Cards; history: readonly CustomCardMoves[]; fromBuild: number; toBuild: number };

export function renumberCustomDeck({ deck, history, fromBuild, toBuild }: Params): Cards {
  const isForward = toBuild >= fromBuild;
  const [oldest, newest] = isForward ? [fromBuild, toBuild] : [toBuild, fromBuild];
  const steps = history
    .filter(({ build }) => build > oldest && build <= newest)
    .map(
      ({ moves }) =>
        new Map(
          moves.map(({ from, to }) => {
            const [before, after] = isForward ? [from, to] : [to, from];
            return [formatCustomDeckEntry(before), formatCustomDeckEntry(after)];
          }),
        ),
    );
  const orderedSteps = isForward ? steps : steps.toReversed();
  const renumber = (entries: string[]) =>
    orderedSteps.reduce((current, moved) => {
      const taken = new Set(moved.values());
      return current.flatMap((entry) => moved.get(entry) ?? (taken.has(entry) ? [] : entry));
    }, entries);
  return { mainDeck: renumber(deck.mainDeck), eggDeck: renumber(deck.eggDeck) };
}
