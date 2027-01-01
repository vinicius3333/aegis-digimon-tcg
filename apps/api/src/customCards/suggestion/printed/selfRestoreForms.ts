import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { PrintedForm } from "#api/customCards/suggestion/printed/readFirstMatch";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { getSelfLook } from "#api/customCards/suggestion/printed/getSelfLook";
import { isNameOnlyFilter } from "#api/customCards/suggestion/printed/isNameOnlyFilter";
import { selfTarget } from "#api/customCards/suggestion/printed/selfTarget";
import { splitDescribedSelf } from "#api/customCards/suggestion/printed/splitDescribedSelf";

export const selfRestoreForms: readonly PrintedForm<Action>[] = [
  [
    /^(?<self>this (?!digimon unsuspends$).+?) (?:unsuspends|(?<choice>may) unsuspend)$/,
    ({ self, choice }) => restore({ self, isChosen: choice !== undefined }),
  ],
  [/^unsuspend (?<self>this digimon with .+)$/, ({ self }) => restore({ self, isChosen: false })],
];

type RestoreParams = { self: FoldedClause | undefined; isChosen: boolean };

function restore({ self, isChosen }: RestoreParams): Action | undefined {
  const [named] = self?.filters ?? [];
  const [name] = named && isNameOnlyFilter(named) ? (named.nameOrTrait ?? []) : [];
  const condition =
    self?.text === "this {cards}" && name
      ? getSelfLook(name)
      : self && splitDescribedSelf({ ...self, text: `${self.text} may unsuspend` })?.condition;
  return condition && { kind: "Unsuspend", target: selfTarget, condition, ...(isChosen && { optional: true }) };
}
