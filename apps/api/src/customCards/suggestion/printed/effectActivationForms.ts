import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { EffectTrigger } from "@aegis/shared/effects/ir/triggers";
import { borrowedEffectForms } from "#api/customCards/suggestion/printed/borrowedEffectForms";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const triggers: Readonly<Record<string, EffectTrigger>> = {
  "when digivolving": "WhenDigivolving",
  "on play": "OnPlay",
  "on deletion": "OnDeletion",
};
const lentTriggers: typeof triggers = { ...triggers, "when attacking": "WhenAttacking" };
const lentTiming = String.raw`\[(?<timing>${Object.keys(lentTriggers).join("|")})\]`;
const timing = String.raw`\[(?<timing>${Object.keys(triggers).join("|")})\]`;
const owned = String.raw`(?:(?<named>this digimon|that digimon|it)|(?<chosen># of your \{cards\}))`;

export const effectActivationForms: readonly PrintedForm<Action>[] = [
  ...borrowedEffectForms,
  [
    /^activate # of this digimon's \[(?<timing>when attacking|security)\] effects$/,
    ({ all, timing: printed }) =>
      all?.values[0] === 1
        ? {
            kind: "ReactivateEffect",
            fromTrigger: printed?.text === "security" ? "Security" : "WhenAttacking",
            count: 1,
          }
        : undefined,
  ],
  [
    /^activate # of (?:that|those) digimon's \[main\] effects$/,
    ({ all }, subject) =>
      all?.values[0] === 1 && subject?.sourceRef === "triggerSubject"
        ? { kind: "ReactivateEffect", fromTrigger: "Main", count: 1, targetSource: "triggerSubject" }
        : undefined,
  ],
  [
    new RegExp(`^activate this digimon's ${timing} effects?$`),
    ({ timing: printed }) => {
      const fromTrigger = printed && triggers[printed.text];
      return fromTrigger && { kind: "ReactivateEffect", fromTrigger, count: 1 };
    },
  ],
  [
    /^activate (?:all (?:of )?)?the \[(?<timing>when digivolving|on deletion)\] effects of the played \{cards\}$/,
    ({ timing: printed }, subject) => {
      const fromTrigger = printed && triggers[printed.text];
      return fromTrigger && subject?.filter.boundRef && subject.count === 1
        ? { kind: "ReactivateEffect", fromTrigger, count: 1, target: subject }
        : undefined;
    },
  ],
  ...[
    new RegExp(`^activate (?<count>#) of ${owned}'s ${timing} effects$`),
    new RegExp(`^activate (?<count>#) of your (?<chosen>\\{cards\\})'s ${timing} effects$`),
    new RegExp(`^activate (?<count>#) (?:of the )?${timing} effects? (?:of|on) ${owned}$`),
  ].map((pattern): PrintedForm<Action> => [
    pattern,
    ({ count, named, chosen, timing: printed }, subject) => {
      const effectType = printed && triggers[printed.text];
      const lender = chosen?.text === "{cards}" ? { ...chosen, text: "# of your {cards}", values: [1] } : chosen;
      const target =
        named?.text === "this digimon" ? selfTarget : readPrintedTarget({ clause: named ?? lender, subject });
      const isKnown = target?.isSelf || target?.sourceRef === "triggerSubject" || chosen !== undefined;
      return count?.values[0] === 1 && effectType && target?.count === 1 && isKnown
        ? {
            kind: "ActivateEffect",
            target,
            effectType,
            ...(!target.isSelf && { count: 1 }),
            ...(chosen && { useLenderAsSource: true }),
          }
        : undefined;
    },
  ]),
  [
    new RegExp(
      `^activate (?<count>#) ${lentTiming} effects? (?:of|on) (?<lender># \\{cards\\}) in this digimon's digivolution cards as (?:an effect of this digimon|if (?:it )?was this digimon's effect|this digimon's effect)$`,
    ),
    ({ count, timing: printed, lender }) => {
      const trigger = printed && lentTriggers[printed.text];
      const [filter] = lender?.filters ?? [];
      return count?.values[0] === 1 && lender?.values[0] === 1 && trigger && filter && isFieldFilter(filter)
        ? {
            kind: "ActivateForeignEffect",
            zone: "digivolutionCards",
            fromTriggers: [trigger],
            filter,
            count: 1,
            asEffectOf: "this Digimon",
          }
        : undefined;
    },
  ],
];
