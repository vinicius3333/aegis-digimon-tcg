import type { Action } from "@aegis/shared/effects/ir/actions/action";
import { getPrintedCount } from "#api/customCards/suggestion/printed/getPrintedCount";
import { getPrintedOwner } from "#api/customCards/suggestion/printed/getPrintedOwner";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";

export const hostedTrashForms: readonly PrintedForm<Action>[] = [
  [
    /^trash (?:any )?(?<cards># \{cards\}) (?:from|in|of) (?<hosts># (?:of (?<owner>your opponent's|their|your) )?\{cards\}) ?'s digivolution cards$/,
    ({ cards, hosts, owner }) => {
      const [held] = cards?.filters ?? [];
      const [host] = hosts?.filters ?? [];
      const isSingle = getPrintedCount(cards) === 1 && getPrintedCount(hosts) === 1;
      return isSingle && held && host?.kind?.join() === "Digimon" && isFieldFilter(host)
        ? {
            kind: "Trash",
            target: {
              filter: {
                ...held,
                controller: owner ? getPrintedOwner(owner.text) : "any",
                zone: "digivolutionCards",
                hostFilter: host,
              },
              count: 1,
            },
          }
        : undefined;
    },
  ],
];
