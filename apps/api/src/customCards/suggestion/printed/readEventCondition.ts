import type { Condition } from "@aegis/shared/effects/ir/predicates/conditions";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";

const forms: readonly PrintedForm<Condition>[] = [
  [
    /^(?:(?:(?:it|this card|this digimon) (?:was|is) )?deleted )other than (?:in|by) battle$/,
    () => ({ kind: "not", condition: { kind: "triggerRemovalCause", removalCause: "byBattle" } }),
  ],
  [
    /^(?:(?:it|this card|this digimon|that digimon) (?:was|is) )?deleted (?:by (?:an effect|effects)|(?:in|by) (?<battle>battle))$/,
    ({ battle }) => ({ kind: "triggerRemovalCause", removalCause: battle ? "byBattle" : "byEffect" }),
  ],
  [
    /^(?:(?:this card|this digimon) was )?played by (?<cards>\{cards\})'s effects?$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isNameOnlyFilter(filter) ? { kind: "triggerPlayedByEffectSource", filter } : undefined;
    },
  ],
  [/^played or digivolved by (?:an effect|effects)$/, () => ({ kind: "triggerPlayedOrDigivolvedByEffect" })],
  [/^played by <decode>$/, () => ({ kind: "triggerPlayedByDecode" })],
  [
    /^(?:(?:it|that digimon) was )?deleted by <overclock>$/,
    () => ({ kind: "triggerRemovalCause", removalCause: "byEffect", removalMechanic: "Overclock" }),
  ],
  [/^attacking by <execute>$/, () => ({ kind: "triggerAttackBy", keyword: "Execute" })],
  [/^(?:an effect|effects) suspended (?:it|them|those digimon|that digimon)$/, () => ({ kind: "triggeredByEffect" })],
  [/^during an attack$/, () => ({ kind: "duringAttack" })],
  [
    /^(?:one of )?(?:your opponent's|an opponent's|their) (?<cards>\{cards\}) is attacking$/,
    ({ cards }) =>
      isAnyDigimon(cards)
        ? { kind: "allOf", conditions: [{ kind: "duringAttack" }, { kind: "isOpponentsTurn" }] }
        : undefined,
  ],
  [
    /^this digimon is battling (?:an opponent's|(?:one of )?your opponent's) (?<cards>\{cards\})$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter)
        ? { kind: "selfBattlesOpponentMatching", filter: { ...filter, controller: "opponent" } }
        : undefined;
    },
  ],
  [
    /^(?:(?:a card was|cards were|it was) )?removed(?: from)? by (?:an effect|effects)$/,
    () => ({ kind: "triggerSecurityRemovedByEffect" }),
  ],
  [/^this card was face-? ?up$/, () => ({ kind: "sourceWasFaceUpSecurity" })],
  [/^(?:this digimon is|it's|it is) attacking$/, () => ({ kind: "triggerAttackerIsSelf" })],
  [
    /^the attacking (?<attacker>\{cards\}) is (?:an? )?(?<cards>\{cards\})$/,
    ({ attacker, cards }) => {
      const [filter] = cards?.filters ?? [];
      return isAnyDigimon(attacker) && filter && isFieldFilter(filter)
        ? { kind: "triggerAttackerMatchesFilter", filter }
        : undefined;
    },
  ],
  [
    /^(?:it|that digimon) digivolved into an? (?<cards>\{cards\}) (?:with|of) the same level$/,
    ({ cards }) => (isAnyDigimon(cards) ? { kind: "triggerDigivolvedSameLevel" } : undefined),
  ],
  [
    /^(?:it|that digimon) has a digivolution card with the same level as (?:the digivolved (?<cards>\{cards\})|it)$/,
    ({ cards }) => (!cards || isAnyDigimon(cards) ? { kind: "triggerSubjectStackHasSameLevel" } : undefined),
  ],
  [
    /^the (?<played>\{cards\}) (?:you )?played is (?:an? )?(?<cards>\{cards\})$/,
    ({ played, cards }) => {
      const [filter] = cards?.filters ?? [];
      return isAnyDigimon(played) && filter && isFieldFilter(filter)
        ? { kind: "triggerSubjectMatchesFilter", filter }
        : undefined;
    },
  ],
  [
    /^your opponent (?:didn't|did not) attack with (?:a |any )?(?<cards>\{cards\}) this turn$/,
    ({ cards }) => (isAnyDigimon(cards) ? { kind: "opponentDidNotAttackWithDigimonThisTurn" } : undefined),
  ],
];

export function readEventCondition(clause: FoldedClause): Condition | undefined {
  return readFirstMatch({ clause, forms });
}

function isAnyDigimon(cards: FoldedClause | undefined): boolean {
  return JSON.stringify(cards?.filters) === '[{"kind":["Digimon"]}]';
}
