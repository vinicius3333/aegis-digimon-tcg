import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { grantKeywords } from "#api/customCards/suggestion/grantKeywords";
import { normalizeSentencePart } from "#api/customCards/suggestion/normalizeSentencePart";
import type { PartWording } from "#api/customCards/suggestion/readPartWordings";
import { readPrintedImmunity } from "#api/customCards/suggestion/readPrintedImmunity";

const traitedSelfGrant =
  /^this digimon with(?: the)? ?\[\*\](?:(?:,or|,|\/|or)\[\*\])* ?trait gains?(<[^<>]+>(?:(?:,|,?and)<[^<>]+>)*)$/;
const topTrashed =
  /^when this digimon's top stacked cards? (?:is|are) trashed,(?:it|this digimon) may attack without suspending$/;

export function readContinuousActions({ template, values, phrases }: PartWording): Action[] | undefined {
  if (topTrashed.test(template)) {
    return [
      {
        kind: "SubTrigger",
        event: "whenDigimonTopTrashed",
        sourceFilter: { isSelfRef: true },
        actions: [
          {
            kind: "Attack",
            target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
            withoutSuspending: true,
            optional: true,
          },
        ],
      },
    ];
  }
  const immunity = readPrintedImmunity({ text: normalizeSentencePart(template), values, phrases, isContinuous: true });
  if (immunity) {
    return [immunity];
  }
  const selfKeywords = traitedSelfGrant.exec(template)?.[1];
  if (selfKeywords) {
    return grantKeywords({
      keywords: selfKeywords,
      target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
      duration: "permanent",
      condition: { kind: "selfHasTrait", filter: { nameOrTrait: [{ tokens: values.map(String), match: "trait" }] } },
    });
  }
  return undefined;
}
