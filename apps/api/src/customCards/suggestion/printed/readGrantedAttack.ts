import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readAttackScope } from "#api/customCards/suggestion/printed/readAttackScope";
import { readGrantedChanges } from "#api/customCards/suggestion/printed/readGrantedChanges";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const { attackScope, duration } = printedPatterns;
const attack = `(?<attack>attacks?(?: ${attackScope})?(?<ready> without suspending)?)`;
const charge = new RegExp(
  `^(?<target>this digimon|# of your \\{cards\\}) may (?<gain>(?:gain <[^<>]+>|get [+-]# dp))(?: (?<duration>${duration}))? and (?:${attack}|battle (?<fought># of (?:your opponent's|their) \\{cards\\}))$`,
);
const revival = new RegExp(
  `^(?<choice>you may )?unsuspend (?<target>this digimon|# of your \\{cards\\})(?:,| )and (?:it|that digimon) ${attack}$`,
);
const sameDigimon: Target = { filter: {}, count: 1, sameTarget: true };

export function readGrantedAttack({ clause, subject }: PrintedPartParams): Action[] | undefined {
  return readCharge({ clause, subject }) ?? readRevival(clause);
}

function readCharge({ clause, subject }: PrintedPartParams): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: charge });
  const { target, gain } = printed ?? {};
  const grant = target &&
    gain && {
      text: `${target.text} may ${gain.text} ${printed?.duration?.text ?? "for the turn"}`,
      values: [...target.values, ...gain.values],
      filters: target.filters,
    };
  const granted = grant && readGrantedChanges({ clause: grant, subject });
  const [first] = granted ?? [];
  if (!(first?.kind === "GainKeyword" || first?.kind === "ModifyDP") || first.target?.count !== 1) {
    return undefined;
  }
  const attacker = first.target.isSelf ? first.target : sameDigimon;
  const rival = readPrintedTarget({ clause: printed?.fought });
  const followUp: Action | undefined = printed?.fought
    ? rival && { kind: "Battle", attacker, target: rival }
    : readAttack({ attacker, attack: printed?.attack, isReady: printed?.ready !== undefined });
  if (!followUp) {
    return undefined;
  }
  if (first.kind === "GainKeyword") {
    return [first, { ...followUp, condition: { kind: "ifThisEffectActed" } }];
  }
  const { optional: _, ...change } = first;
  return [{ kind: "Modal", choose: 1, optional: true, options: [[change, followUp]] }];
}

function readRevival(clause: FoldedClause): Action[] | undefined {
  const printed = matchFoldedClause({ clause, pattern: revival });
  const target = readPrintedTarget({ clause: printed?.target });
  if (target?.count !== 1) {
    return undefined;
  }
  const attacker = target.isSelf ? target : sameDigimon;
  const followUp = readAttack({ attacker, attack: printed?.attack, isReady: printed?.ready !== undefined });
  const actions: Action[] | undefined = followUp && [{ kind: "Unsuspend", target }, followUp];
  return actions && printed?.choice ? [{ kind: "Modal", choose: 1, optional: true, options: [actions] }] : actions;
}

type AttackParams = { attacker: Target; attack: FoldedClause | undefined; isReady: boolean };

function readAttack({ attacker, attack: printed, isReady }: AttackParams): Action | undefined {
  const scope = readAttackScope(printed);
  return scope && { kind: "Attack", target: attacker, withoutSuspending: isReady, ...scope, mandatory: true };
}
