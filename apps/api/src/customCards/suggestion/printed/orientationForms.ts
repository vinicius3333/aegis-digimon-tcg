import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import { readPrintedTarget } from "#api/customCards/suggestion/printed/readPrintedTarget";

const states = [false, true] as const;

export const orientationForms: readonly PrintedForm<Action>[] = [
  [
    /^(?:(?<led># of (?:your|your opponent's|their) \{cards\}) may change orientation|change the orientation of (?<changed># of (?:your|your opponent's|their) \{cards\}))$/,
    ({ led, changed }) => {
      const target = readPrintedTarget({ clause: led ?? changed });
      return target?.count === 1 && target.filter.suspended === undefined
        ? {
            kind: "Modal",
            choose: 1,
            options: states.map((suspended) => [
              {
                kind: suspended ? "Unsuspend" : "Suspend",
                target: { ...target, filter: { ...target.filter, suspended } },
              },
            ]),
            ...(led && { optional: true }),
          }
        : undefined;
    },
  ],
];
