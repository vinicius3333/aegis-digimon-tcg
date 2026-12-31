import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import { grantKeywords } from "#api/customCards/suggestion/grantKeywords";
import { normalizeSentencePart } from "#api/customCards/suggestion/normalizeSentencePart";
import type { PartWording } from "#api/customCards/suggestion/readPartWordings";
import { readPrintedImmunity } from "#api/customCards/suggestion/readPrintedImmunity";

const traitedSelfGrant =
  /^this digimon with(?: the)? ?\[\*\](?:(?:,or|,|\/|or)\[\*\])* ?trait gains?(<[^<>]+>(?:(?:,|,?and)<[^<>]+>)*)$/;
const grant = /^all (?:of )?your ?\{cards\} ?gain(<[^<>]+>(?:(?:,|,?and)<[^<>]+>)*)$/;
const protection =
  /^when any of your ?\{cards\} ?would leave the battle area other than by your effects,by deleting # of your ?\{cards\} ?,they don't leave$/;
const topTrashed =
  /^when this digimon's top stacked cards? (?:is|are) trashed,(?:it|this digimon) may attack without suspending$/;

type Params = PartWording & { isAllTurns?: boolean };
export function readContinuousActions({ template, values, phrases, isAllTurns }: Params): Action[] | undefined {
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
  const [affected, payment] = phrases.map((phrase): Filter => JSON.parse(phrase));
  if (!affected?.kind?.length || !affected.kind.every((kind) => kind === "Digimon" || kind === "Tamer")) {
    return undefined;
  }
  const target: Target = { filter: { ...affected, controller: "mine" }, count: "all" };
  const keywords = grant.exec(template)?.[1];
  if (
    isAllTurns &&
    keywords &&
    phrases.length === 1 &&
    values.length === 0 &&
    affected.kind.length === 1 &&
    affected.kind[0] === "Digimon"
  ) {
    return grantKeywords({ keywords, target, duration: "permanent" });
  }
  if (protection.test(template) && values[0] === 1 && payment?.kind?.length === 1 && payment.kind[0] === "Tamer") {
    return [
      {
        kind: "Replacement",
        event: "wouldLeavePlay",
        mode: "prevent",
        optional: true,
        affectsAll: true,
        leaveCause: "otherThanYourEffect",
        sourceFilter: target.filter,
        target,
        cost: { kind: "deleteOwn", target: { count: 1, filter: { ...payment, controller: "mine" } } },
      },
    ];
  }
  return undefined;
}
