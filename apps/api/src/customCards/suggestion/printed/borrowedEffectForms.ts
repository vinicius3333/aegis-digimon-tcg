import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { EffectTrigger } from "@aegis/shared/effects/ir/triggers";
import { getTestedReference } from "#api/customCards/suggestion/printed/getTestedReference";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";

const triggers: Readonly<Record<string, EffectTrigger>> = {
  "when digivolving": "WhenDigivolving",
  "on play": "OnPlay",
  "on deletion": "OnDeletion",
};
const timing = Object.keys(triggers).join("|");
const borrowed = "as (?:an effect of this digimon|this digimon's effect)";

export const borrowedEffectForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(`^activate (?<count>#) of its \\[(?<timing>${timing})\\] effects?$`),
    ({ count, timing: printed }, subject) => {
      const trigger = printed && triggers[printed.text];
      const boundRef = subject && getTestedReference(subject);
      return count?.values[0] === 1 && trigger && boundRef
        ? {
            kind: "ActivateForeignEffect",
            zone: "battleArea",
            fromTriggers: [trigger],
            filter: { kind: ["Digimon"], boundRef },
            count: 1,
            useLenderAsSource: true,
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^activate (?<count>#) \\[(?<timing>${timing})\\] effects? (?:of|on) (?:the (?:placed card|card placed by this effect)|that (?:card|digimon)) ${borrowed}$`,
    ),
    ({ count, timing: printed }, subject) => {
      const effectType = printed && triggers[printed.text];
      return count?.values[0] === 1 && effectType && subject?.isSelf
        ? {
            kind: "ActivateEffect",
            target: { filter: { controller: "mine", zone: "digivolutionCards" }, count: 1 },
            effectType,
            asEffectOf: "this Digimon",
            lastPlacedOnly: true,
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^activate (?<count>#) \\[(?<timing>${timing})\\] effects? (?:of|on) (?:a|(?<lenders>#)) face-up (?<lender>\\{cards\\}) in your security stack ${borrowed}$`,
    ),
    ({ count, timing: printed, lenders, lender }) => {
      const trigger = printed && triggers[printed.text];
      const [filter] = lender?.filters ?? [];
      const isOne = count?.values[0] === 1 && (lenders?.values[0] ?? 1) === 1;
      return isOne && trigger && filter && isFieldFilter(filter)
        ? {
            kind: "ActivateForeignEffect",
            zone: "security",
            fromTriggers: [trigger],
            filter: { ...filter, controller: "mine", faceUp: true },
            count: 1,
            asEffectOf: "this Digimon",
          }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^activate (?<count>#) \\[(?<timing>${timing})\\] or \\[(?<other>${timing})\\] effects? (?:of|on) (?<lender># of your \\{cards\\})$`,
    ),
    ({ count, timing: printed, other, lender }) => {
      const first = printed && triggers[printed.text];
      const second = other && triggers[other.text];
      const [filter] = lender?.filters ?? [];
      const isOne = count?.values[0] === 1 && lender?.values[0] === 1;
      return isOne && first && second && filter && isFieldFilter(filter)
        ? {
            kind: "ActivateForeignEffect",
            zone: "battleArea",
            fromTriggers: [first, second],
            filter: { ...filter, controller: "mine" },
            count: 1,
          }
        : undefined;
    },
  ],
];
