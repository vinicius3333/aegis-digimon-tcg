import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import { parseCommunityCardText } from "@aegis/shared/customCards/import/parseCommunityCardText";
import { splitCommunityCardTexts } from "@aegis/shared/customCards/import/splitCommunityCardTexts";
import { parseCustomCardFacts } from "@aegis/shared/customCards/parseCustomCardFacts";
import { createPastedCardKeys } from "@/customCards/lab/workspace/createPastedCardKeys";
import type { PastedCard } from "@/customCards/lab/workspace/PastedCard";
import type { PastedCards } from "@/customCards/lab/workspace/PastedCards";

export function readPastedCards(text: string): PastedCards | undefined {
  const split = splitCommunityCardTexts(text);
  if (split === undefined) {
    return undefined;
  }
  const cards: PastedCard[] = [];
  const getKey = createPastedCardKeys();
  const unreadTexts = [...split.unreadTexts];
  const problemTexts: string[] = [];
  for (const cardText of split.cardTexts) {
    const read = parseCommunityCardText(cardText);
    if (read === undefined) {
      unreadTexts.push(cardText);
      continue;
    }
    const parsed = parseCustomCardFacts({ evoCosts: [], attributes: [], types: [], ...read.facts });
    if (!parsed.ok) {
      problemTexts.push(cardText);
    }
    cards.push({
      key: getKey(read.facts.name ?? ""),
      facts: read.facts,
      completeFacts: parsed.ok ? parsed.facts : undefined,
      missingFields: parsed.ok ? [] : parsed.problems.map(({ path }) => path[0] as keyof CustomCardFacts),
      unplacedLines: read.unplacedLines,
    });
  }
  return {
    cards: cards.sort((first, second) => Number(!!first.completeFacts) - Number(!!second.completeFacts)),
    unreadLines: unreadTexts.flatMap((unread) => unread.split("\n")).filter((line) => line.trim() !== ""),
    remainingTexts: problemTexts.length > 0 ? [...unreadTexts, ...problemTexts] : [],
  };
}
