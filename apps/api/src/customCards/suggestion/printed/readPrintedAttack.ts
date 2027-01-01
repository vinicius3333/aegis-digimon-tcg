import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readAttackScope } from "#api/customCards/suggestion/printed/readAttackScope";
import { readChosenAction } from "#api/customCards/suggestion/printed/readChosenAction";
import { type PrintedForm, readFirstMatch } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";

const { attackScope, target } = printedPatterns;
const attack = `(?<attack>attacks?(?: ${attackScope})?)`;
const unsuspendedDigimon = '{"kind":["Digimon"],"suspended":false}';
const mover = `(?:(?<target>${target})|(?<one>(?:any|one) of (?:them|those digimon)))`;

const forms: readonly PrintedForm<Action>[] = [
  [/^end (?:that|the|this) attack$/, () => ({ kind: "EndAttack" })],
  [
    new RegExp(`^(?:change|switch) the (?:attack target|target of (?:the |that )?attack) to (?<target>${target})$`),
    ({ target: printed }, subject) => {
      const redirected = readPrintedTarget({ clause: printed, subject });
      return redirected?.count === 1 ? { kind: "RedirectAttack", target: redirected } : undefined;
    },
  ],
  [
    /^(?:this digimon attacks|attack with this digimon)(?<ready> without suspending(?: it)?)?$/,
    ({ ready }) => ({ kind: "Attack", target: selfTarget, ...(ready && { withoutSuspending: true }) }),
  ],
  [
    /^your opponent (?:must )?attacks? with (?:(?<target># of their \{cards\})|the chosen \{cards\})$/,
    ({ target: printed }, subject) => {
      const attacker = readPrintedTarget({ clause: printed });
      const chosen = subject?.fromSelectionRef ? subject : undefined;
      const forced = printed ? attacker && { ...attacker, chooser: "opponent" as const } : chosen;
      return forced?.count === 1
        ? { kind: "Attack", target: forced, mandatory: true, attackTargetScope: "any" }
        : undefined;
    },
  ],
  [
    new RegExp(
      `^${mover} (?<choice>may )?${attack}(?<ready> without suspending(?: it)?)?(?<standing> even if unsuspended)?$`,
    ),
    ({ target: printed, one, choice, attack: declared, ready, standing }, subject) =>
      readAttack({
        isOnStanding: standing !== undefined,
        attacker: one ? getTriggerSubject(subject) : readPrintedTarget({ clause: printed, subject }),
        declared,
        isReady: ready !== undefined,
        isChosen: choice !== undefined,
      }),
  ],
  [
    /^(?<target># of your \{cards\}) (?<attack>attacks? # of (?:your opponent's|their) (?<rival>\{cards\})) with fewer digivolution cards than it(?<unsuspended>\. ?it can also attack your opponent's (?<others>\{cards\}) with this effect)?$/,
    ({ target: printed, attack: declared, unsuspended, others }) => {
      const action = readAttack({ attacker: readPrintedTarget({ clause: printed }), declared, isReady: false });
      const isKnown = !others || JSON.stringify(others.filters[0]) === unsuspendedDigimon;
      return action && isKnown
        ? ({
            ...action,
            defenderHasFewerDigivolutionCards: true,
            ...(unsuspended && { canAttackUnsuspended: true }),
          } as Action)
        : undefined;
    },
  ],
  [
    new RegExp(
      `^${attack} with (?<target>this digimon|that digimon|it|# of your \\{cards\\})(?: for the turn)?(?<ready> without suspending(?: it)?)?$`,
    ),
    ({ target: printed, attack: declared, ready }, subject) =>
      readAttack({
        attacker: readPrintedTarget({ clause: printed, subject }),
        declared,
        isReady: ready !== undefined,
      }),
  ],
];

export function readPrintedAttack({ clause, subject }: PrintedPartParams): Action | undefined {
  return readChosenAction({ clause, read: (chosen) => readFirstMatch({ clause: chosen, forms, subject }) });
}

type AttackParams = {
  attacker: Target | undefined;
  declared: FoldedClause | undefined;
  isReady: boolean;
  isChosen?: boolean;
  isOnStanding?: boolean;
};

function readAttack({ attacker, declared, isReady, isChosen, isOnStanding }: AttackParams): Action | undefined {
  const scope = readAttackScope(declared);
  const isOwn = attacker?.count === 1 && !/^(?:opponent|any)$/.test(attacker.filter.controller ?? "");
  const isUnclear = isOnStanding && scope?.attackTargetScope !== "digimon";
  return attacker && isOwn && scope && !isUnclear
    ? {
        kind: "Attack",
        target: attacker,
        withoutSuspending: isReady,
        ...scope,
        ...(isOnStanding && { canAttackUnsuspended: true }),
        ...(isChosen && { optional: true }),
      }
    : undefined;
}

function getTriggerSubject(subject: Target | undefined): Target | undefined {
  return subject?.sourceRef === "triggerSubject" ? subject : undefined;
}
