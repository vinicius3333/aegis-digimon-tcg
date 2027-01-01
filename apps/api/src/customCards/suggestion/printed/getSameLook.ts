import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { getComparedLook } from "#api/customCards/suggestion/printed/getComparedLook";

type Params = { attribute: string; reference: string };

export function getSameLook({ attribute, reference }: Params): Filter | undefined {
  if (attribute === "orientation") {
    return reference === "this digimon" ? { sameOrientationAsSource: true } : undefined;
  }
  const isNamed = attribute === "name";
  const { relativeTo, ...others } =
    getComparedLook({
      attribute: isNamed ? "level" : attribute.replace(/^number of /, ""),
      limit: "lower",
      reference,
    }) ?? {};
  if (!relativeTo || Object.keys(others).length > 0) {
    return undefined;
  }
  if (!isNamed) {
    return { relativeTo: { ...relativeTo, op: "eq" } };
  }
  return /'s| has$/.test(reference) ? undefined : { sameNameAsSelection: relativeTo.selectionRef };
}
