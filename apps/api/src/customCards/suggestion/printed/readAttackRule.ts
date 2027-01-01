import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const foe = "(?:(?:your opponent's|their) )?";
const rules = [
  `(?:can|may)(?: also)? attack ${foe}(?<attacked>\\{cards\\})(?<fewer> with fewer digivolution cards than this digimon)?`,
  "can't attack (?<shielded>this digimon)",
  `can't attack ${foe}(?<spared>\\{cards\\})`,
  "(?<unblockable>(?:is|are) unblockable)",
  "(?<steady>can't have (?:its|their) attack targets? (?:switched|changed))",
  "(?:doesn't|don't) activate (?:the )?\\[security\\] (?:effects|skills) (?:on|of) (?:any )?(?<muted>\\{cards\\}) (?:it checks|they check)",
  "can only attack (?<only>\\{cards\\})",
  `can't be blocked by ${foe}(?<blocker>\\{cards\\})`,
  "can only digivolve into (?<into>\\{cards\\})",
].join("|");
const rule = new RegExp(
  `^(?<target>${printedPatterns.target})(?:(?<kept>'s attack targets? can't (?:change|be (?:switched|changed)))| (?:${rules}))(?: (?<duration>${printedPatterns.duration}))?$`,
);

export function readAttackRule({ clause, subject, isContinuous }: PrintedPartParams): Action | undefined {
  const printed = matchFoldedClause({ clause, pattern: rule });
  const target = readPrintedTarget({ clause: printed?.target, subject });
  const duration = printed && readPrintedDuration({ clause: printed.duration, isContinuous });
  if (!printed || !target || !duration || (isContinuous && !target.isSelf && target.count !== "all")) {
    return undefined;
  }
  const { attacked, fewer, only, blocker, into, shielded, spared, unblockable, steady, kept, muted } = printed;
  const terms = { target, duration };
  if (into) {
    const [filter] = into.filters;
    return filter && { kind: "RestrictDigivolveInto", into: filter, ...terms };
  }
  if (steady || kept) {
    return { kind: "Restrict", restriction: "attackTargetChange", ...terms };
  }
  if (unblockable) {
    return { kind: "Restrict", restriction: "cantBeBlocked", ...terms };
  }
  if (shielded) {
    return target.isSelf
      ? undefined
      : ({ kind: "Restrict", restriction: "attack", specificTarget: "source", ...terms } as Action);
  }
  if (muted) {
    return JSON.stringify(muted.filters[0]) === '{"kind":["Option"]}'
      ? { kind: "DisableSecurityEffect", sourceKind: "option", ...terms }
      : undefined;
  }
  const facts = readDigimonFacts(attacked ?? only ?? blocker ?? spared);
  if (spared) {
    return facts && Object.keys(facts).length === 0
      ? { kind: "Restrict", restriction: "cantAttackDigimon", ...terms }
      : undefined;
  }
  const hasNoStack = facts?.digivolutionCards === "none";
  if (attacked) {
    const defender = readDefender({ facts, hasFewer: fewer !== undefined });
    return defender && { kind: "GrantCanAttackUnsuspended", ...terms, ...defender };
  }
  if (only) {
    return facts?.suspended === true && Object.keys(facts).length === 1
      ? { kind: "Restrict", restriction: "attackOnlySuspendedDigimon", ...terms }
      : undefined;
  }
  const blockers: Filter = { kind: ["Digimon"], ...facts };
  if (!facts || !isFieldFilter(blockers)) {
    return undefined;
  }
  const factCount = Object.keys(facts).length;
  if (hasNoStack && factCount === 1) {
    return { kind: "Restrict", restriction: "cantBeBlockedByNoDigivolution", ...terms };
  }
  return {
    kind: "Restrict",
    restriction: "cantBeBlocked",
    ...(factCount > 0 && { blockers }),
    ...terms,
  };
}

type Defender = { noDigivolutionCards?: true; defenderLevelMax?: number; defenderHasFewerDigivolutionCards?: true };
type DefenderParams = { facts: Omit<Filter, "kind"> | undefined; hasFewer: boolean };

function readDefender({ facts, hasFewer }: DefenderParams): Defender | undefined {
  const { suspended, digivolutionCards, levelComparison, ...others } = facts ?? {};
  const isKnown =
    suspended === false &&
    Object.keys(others).length === 0 &&
    (digivolutionCards === undefined || digivolutionCards === "none") &&
    (levelComparison === undefined || levelComparison.op === "lte");
  return isKnown
    ? {
        ...(digivolutionCards && { noDigivolutionCards: true }),
        ...(levelComparison && { defenderLevelMax: levelComparison.value }),
        ...(hasFewer && { defenderHasFewerDigivolutionCards: true }),
      }
    : undefined;
}

function readDigimonFacts(cards: FoldedClause | undefined): Omit<Filter, "kind"> | undefined {
  const { kind, ...facts } = cards?.filters[0] ?? {};
  return kind?.join() === "Digimon" ? facts : undefined;
}
