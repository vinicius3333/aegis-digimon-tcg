import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const duration = "permanent";

const forms: readonly PrintedForm<Action>[] = [
  [
    /^the turn end condition is (?:the|your) opponent having # or more memory$/,
    ({ all }) => {
      const minimum = getPrintedCount(all);
      return minimum === undefined ? undefined : { kind: "SetTurnEndMemory", minimum };
    },
  ],
  [
    /^(?<seat>your opponent|players) can't gain memory (?:except|other than) (?:with|by|from) (?<cards>\{cards\}) effects$/,
    ({ seat, cards }) =>
      JSON.stringify(cards?.filters[0]) === '{"kind":["Tamer"]}'
        ? {
            kind: "RestrictMemoryGain",
            seat: seat?.text === "players" ? "any" : "opponent",
            exceptTamerEffects: true,
            duration,
          }
        : undefined,
  ],
  [
    /^(?:your opponent|(?<all>players)) can't reduce (?<cost>digivolution|play) costs$/,
    ({ all, cost }) => ({
      kind: "RestrictCostReduction",
      seat: all ? "any" : "opponent",
      costType: cost?.text === "play" ? "play" : "digivolve",
      duration,
    }),
  ],
  [
    /^players can't ignore digivolution requirements$/,
    () => ({ kind: "CannotIgnoreDigivolutionRequirements", affects: "both", duration }),
  ],
  [
    /^the \[when digivolving\] effects (?:on|of) (?<cards>\{cards\}) don't activate$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter?.kind?.join() === "Digimon"
        ? {
            kind: "Restrict",
            target: { filter: { ...filter, controller: "any" }, count: "all" },
            restriction: "cannotActivateWhenDigivolving",
            duration,
          }
        : undefined;
    },
  ],
  [
    /^the \[security\] effects on (?:the )?cards checked by this digimon don't activate$/,
    () => ({ kind: "DisableSecurityEffect", target: selfTarget, sourceKind: "any", duration }),
  ],
  [
    /^effects can't trash (?<cards>\{cards\}) in (?:this digimon's|its) digivolution cards$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return (
        filter && {
          kind: "Restrict",
          target: { filter: { ...filter, zone: "digivolutionCards", isSelfRef: true }, count: "all" },
          restriction: "beTrashed",
          duration,
        }
      );
    },
  ],
  [
    /^all of your opponent's (?<cards>\{cards\}) gain " \[your turn\] you must trash (?<count>#) card from hand to unsuspend this digimon\.?"$/,
    ({ cards, count }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter) && getPrintedCount(count) === 1
        ? {
            kind: "Restrict",
            target: { filter: { ...filter, controller: "opponent" }, count: "all" },
            restriction: "unsuspendHandTrashCost",
            duration,
          }
        : undefined;
    },
  ],
  [
    /^this digimon can't digivolve into (?<cards>\{cards\})$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isNameOnlyFilter(filter)
        ? {
            kind: "RestrictDigivolveInto",
            target: selfTarget,
            into: { excludeNameOrTrait: filter.nameOrTrait },
            duration,
          }
        : undefined;
    },
  ],
  [
    /^this digimon can't have less than # dp$/,
    ({ all }) => {
      const floor = getPrintedCount(all);
      return floor === undefined ? undefined : { kind: "MinDpFloor", target: selfTarget, floor, duration };
    },
  ],
  [
    /^your <vortex> can also attack players$/,
    () => ({
      kind: "GrantVortexCanAttackPlayers",
      target: { filter: { controller: "mine", kind: ["Digimon"] }, count: "all" },
      duration: "forTheTurn",
    }),
  ],
  [
    /^change <security attack -> to <security attack \+> on all of your (?<cards>\{cards\})$/,
    ({ cards }) => {
      const [filter] = cards?.filters ?? [];
      return filter && isFieldFilter(filter)
        ? {
            kind: "SecurityAttackInvert",
            target: { filter: { ...filter, controller: "mine" }, count: "all" },
            duration: "forTheTurn",
          }
        : undefined;
    },
  ],
];

export function readSeatRule(clause: FoldedClause): Action | undefined {
  return readFirstMatch({ clause, forms });
}
