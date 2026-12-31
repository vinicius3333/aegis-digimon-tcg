import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import type { ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";
import { isPermanentFilter } from "#api/customCards/suggestion/isPermanentFilter";
import { printedDurations } from "#api/customCards/suggestion/printedDurations";

type Params = {
  text: string;
  values: readonly ClauseValue[];
  phrases: readonly string[];
  isContinuous: boolean;
};

const protectedCard = String.raw`(?<target>this digimon|# of your \{cards\})`;
const effects = String.raw`(?:your opponent's|their) (?<source>\{cards\}|digimon|tamer|option)? ?(?:'s|s')? ?(?:cards?|effects)?`;
const lasting = `(?: (?<duration>${Object.keys(printedDurations).join("|")}))?`;
const wordings = [
  `${protectedCard} (?:is|are) unaffected by ${effects}${lasting}`,
  `${protectedCard} (?:isn't|is not|aren't|are not) affected by ${effects}${lasting}`,
  `${effects} (?:don't|do not) affect ${protectedCard}${lasting}`,
].map((wording) => new RegExp(`^${wording}$`, "d"));
const sourceKinds = { digimon: "Digimon", tamer: "Tamer", option: "Option" } as const;

export function readPrintedImmunity({ text, values, phrases, isContinuous }: Params): Action | undefined {
  const printed = wordings.map((wording) => wording.exec(text)).find((match) => match !== null);
  const { duration, target: protectedText = "", source = "" } = printed?.groups ?? {};
  const lasts = duration === undefined ? (isContinuous ? "permanent" : undefined) : printedDurations[duration];
  if (!printed || !lasts || (isContinuous && duration !== undefined)) {
    return undefined;
  }
  const getFilter = (group: string): Filter | undefined => {
    const [start = 0] = printed.indices?.groups?.[group] ?? [];
    return JSON.parse(phrases[text.slice(0, start).split("{cards}").length - 1] ?? "null") ?? undefined;
  };
  const target = getTarget({ protectedText, values, filter: getFilter("target") });
  const fromSourceKind = source === "{cards}" ? getOnlyKind(getFilter("source")) : getSourceKind(source);
  if (!target || (source !== "" && !fromSourceKind)) {
    return undefined;
  }
  return {
    kind: "Restrict",
    target,
    restriction: "beAffected",
    duration: lasts,
    ...(fromSourceKind && { fromSourceKind }),
    byOpponentEffectsOnly: true,
  };
}

type SourceKinds = (typeof sourceKinds)[keyof typeof sourceKinds][];

function getSourceKind(source: string): SourceKinds | undefined {
  return source in sourceKinds ? [sourceKinds[source as keyof typeof sourceKinds]] : undefined;
}

function getOnlyKind(filter: Filter | undefined): SourceKinds | undefined {
  return filter && Object.keys(filter).length === 1 && filter.kind?.length === 1
    ? getSourceKind(filter.kind[0]?.toLowerCase() ?? "")
    : undefined;
}

type TargetParams = { protectedText: string; values: readonly ClauseValue[]; filter: Filter | undefined };

function getTarget({ protectedText, values: [count], filter }: TargetParams): Target | undefined {
  if (protectedText === "this digimon") {
    return { filter: { isSelfRef: true }, count: 1, isSelf: true };
  }
  return filter && isPermanentFilter(filter) && typeof count === "number" && count > 0
    ? { filter: { ...filter, controller: "mine" }, count }
    : undefined;
}
