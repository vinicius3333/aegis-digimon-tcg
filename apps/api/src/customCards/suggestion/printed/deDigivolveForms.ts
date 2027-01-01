import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

export const deDigivolveForms: readonly PrintedForm<Action>[] = [
  [
    /^(?:trigger )?<de-digivolve (?<amount>#)> ?(?:on )?(?<target>up to # (?:of (?:your opponent's|their) )?\{cards\}|# \{cards\}|it|that digimon)$/,
    ({ amount: printed, target: affected }, subject) => {
      const amount = getPrintedCount(printed);
      const target = readPrintedTarget({ clause: affected, subject });
      return amount === undefined || !target || target.isSelf
        ? undefined
        : { kind: "DeDigivolve", target: target.upTo ? { ...target, minimum: 1 } : target, amount };
    },
  ],
];
