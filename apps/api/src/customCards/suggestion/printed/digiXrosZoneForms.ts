import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";

const sources = String.raw`# cards? (?:from )?under your (?<tamers>\{cards\}) and # cards? from trash`;

export const digiXrosZoneForms: readonly PrintedForm<Action>[] = [
  [
    new RegExp(
      `^(?:${sources} can also be placed for (?:its|their) digixros|place ${sources.replace("tamers", "placed")} as digivolution cards for (?:a|its|their|the) digixros)$`,
    ),
    ({ all, tamers, placed }) =>
      all?.values.every((count) => count === 1) && (tamers ?? placed)?.filters[0]?.kind?.join() === "Tamer"
        ? { kind: "DigiXrosMaterialZoneExpansion", zones: ["underTamers", "trash"], duration: "forTheTurn" }
        : undefined,
  ],
];
