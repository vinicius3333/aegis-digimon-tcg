import { type LinkCategory, type LinkHostKind, parseLinkCategory } from "#shared/cards/parseLinkCategory";
import { CardKind } from "#shared/schema/enums";

const requirementBody = /^\[Link\]\s*(.*?)\s*:/i;
const eitherKind = /\b(?:Digimon or Tamer|Tamer or Digimon)\b(?![^[]*\])/gi;
const alternativeBreak = /\s+or\s+(?=\[|Lv\.|Digimon\b|Tamer\b)/i;
const hostKind =
  /(?<phrase>\s*\b(?<kind>Digimon\/Tamer|Digimon|Tamer)\b(?![^[]*\])(?<description>\s+with(?:\s+(?:the|an?))?\b)?\s*)/i;
const nameBreak = /(?<=\])\s*\/\s*(?=\[)/;
const sharedCategory = /\]([^\]]*)$/;
const hostKindsByPhrase: Readonly<Record<string, readonly LinkHostKind[]>> = {
  digimon: [CardKind.Digimon],
  tamer: [CardKind.Tamer],
  "digimon/tamer": [CardKind.Digimon, CardKind.Tamer],
};

export function parseLinkCategories(requirement: string): LinkCategory[] | undefined {
  const body = requirementBody.exec(requirement)?.[1];
  if (body === undefined) {
    return undefined;
  }
  let describedKinds: readonly LinkHostKind[] | undefined;
  const categories = body
    .replace(eitherKind, "Digimon/Tamer")
    .split(alternativeBreak)
    .flatMap((alternative) => {
      const { phrase, kind, description } = hostKind.exec(alternative)?.groups ?? {};
      if (phrase && kind) {
        describedKinds = description ? hostKindsByPhrase[kind.toLowerCase()] : undefined;
      }
      const hostKinds = kind ? hostKindsByPhrase[kind.toLowerCase()] : describedKinds;
      const text = phrase ? alternative.replace(phrase, " ").trim() : alternative;
      return readAlternative({ text, hostKinds, isDescribed: describedKinds !== undefined });
    });
  return categories.every((category) => category !== undefined) ? categories : undefined;
}

type AlternativeParams = { text: string; hostKinds: readonly LinkHostKind[] | undefined; isDescribed: boolean };

function readAlternative({ text, hostKinds, isDescribed }: AlternativeParams): (LinkCategory | undefined)[] {
  if (!hostKinds) {
    return readNames(text);
  }
  if (text === "") {
    return [isDescribed ? undefined : { hostKinds }];
  }
  return readNames(text).map((category) => {
    const isLevelOfTamer = category && "minLevel" in category && !hostKinds.includes(CardKind.Digimon);
    const isLooseName = isDescribed && category && "match" in category && category.match === "name";
    return category && !isLevelOfTamer && !isLooseName ? { ...category, hostKinds } : undefined;
  });
}

function readNames(text: string): (LinkCategory | undefined)[] {
  const names = text.split(nameBreak);
  const category = sharedCategory.exec(text)?.[1] ?? "";
  return names.map((name, index) =>
    parseLinkCategory(`[Link] ${index === names.length - 1 ? name : `${name}${category}`}:`),
  );
}
