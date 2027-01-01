import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { isFieldFilter } from "#api/customCards/suggestion/printed/isFieldFilter";

type Params = Partial<Record<"cards" | "hosts", FoldedClause>>;

export function getTrashAndStackCards({ cards, hosts }: Params): Filter | undefined {
  const [filter] = cards?.filters ?? [];
  const [host] = hosts?.filters ?? [];
  return filter && host && isFieldFilter(host)
    ? {
        ...filter,
        controller: "mine",
        zone: ["trash", "digivolutionCards"],
        hostFilter: { ...host, controller: "mine" },
      }
    : undefined;
}
