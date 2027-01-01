import { getSuggestionCatalog } from "#api/customCards/suggestion/getSuggestionCatalog";

const namedCards =
  /\[[^[\]]{1,60}\](?:(?:, ?or ?|, ?| or ?|or ?| ?\/ ?)\[[^[\]]{1,60}\])* ?(?=(?:digimon|tamers?|options?|cards?)\b)/gi;
const bracketed = /[^[\]]+(?=\])/g;

let officialTraits: ReadonlySet<string> | undefined;

export function restateNamedTraits(text: string): string {
  return text.replace(namedCards, (named) =>
    (named.match(bracketed) ?? []).every((name) => getOfficialTraits().has(name.toLowerCase()))
      ? `${named.trimEnd()} trait `
      : named,
  );
}

function getOfficialTraits(): ReadonlySet<string> {
  if (officialTraits === undefined) {
    const { cards } = getSuggestionCatalog();
    const cardNames = new Set(cards.map(({ nameEn }) => nameEn.toLowerCase()));
    const traits = cards.flatMap(({ forms = [], attributes = [], types = [] }) => [...forms, ...attributes, ...types]);
    officialTraits = new Set(traits.map((trait) => trait.toLowerCase()).filter((trait) => !cardNames.has(trait)));
  }
  return officialTraits;
}
