import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { matchFoldedClause } from "#api/customCards/suggestion/printed/matchFoldedClause";
import type { PrintedPartParams } from "#api/customCards/suggestion/printed/PrintedPartParams";
import { printedPatterns } from "#api/customCards/suggestion/printed/printedPatterns";
import { readPrintedDuration } from "#api/customCards/suggestion/printed/readPrintedDuration";

const lasting = `(?: (?<duration>${printedPatterns.duration}))?`;
const securityPower = new RegExp(
  `^(?:have )?all of (?<owner>your opponent's|their|your) security digimon (?:gets?|have) (?<sign>[+-])# dp${lasting}$`,
);
const blockedPlay = new RegExp(
  `^your opponent can't (?<verb>play|use) (?:any )?(?<cards>\\{cards\\})(?<effect> by effects)?${lasting}$`,
);
const closedSecurity = new RegExp(`^your opponent can't add cards to (?:the |their )?security stacks?${lasting}$`);

export function readSeatWideChange({ clause, isContinuous }: PrintedPartParams): Action | undefined {
  const power = matchFoldedClause({ clause, pattern: securityPower });
  if (power) {
    const amount = getPrintedCount(clause);
    const duration = readPrintedDuration({ clause: power.duration, isContinuous });
    return amount && duration
      ? {
          kind: "ModifySecurityDP",
          controller: power.owner?.text === "your" ? "mine" : "opponent",
          amount: power.sign?.text === "-" ? -amount : amount,
          duration,
        }
      : undefined;
  }
  const closed = matchFoldedClause({ clause, pattern: closedSecurity });
  const closedFor = closed && !isContinuous && readPrintedDuration({ clause: closed.duration });
  if (closedFor) {
    return { kind: "GlobalRestrict", restriction: "opponentCannotAddToSecurity", duration: closedFor };
  }
  const blocked = matchFoldedClause({ clause, pattern: blockedPlay });
  const duration = blocked && readPrintedDuration({ clause: blocked.duration, isContinuous });
  const [filter] = blocked?.cards?.filters ?? [];
  if (!blocked || !duration || !filter?.kind || Object.keys(filter).length > 1) {
    return undefined;
  }
  const isUse = blocked.verb?.text === "use";
  return isUse === (filter.kind.join() === "Option")
    ? {
        kind: "RestrictPlay",
        seat: "opponent",
        filter,
        mode: "play",
        ...(blocked.effect && { byEffectOnly: true }),
        duration,
      }
    : undefined;
}
