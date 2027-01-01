import type { ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";

type Params = { values: readonly ClauseValue[]; officialNames: SuggestionIndex["officialNames"] };

const tokenCardNames: Readonly<Record<string, string>> = { "atho, rené & por": "AthoRenePor Token" };

export function getOfficialValues({ values, officialNames }: Params): ClauseValue[] {
  return values.map((value) =>
    typeof value === "string"
      ? (tokenCardNames[value.toLowerCase()] ?? officialNames.get(value.toLowerCase()) ?? value)
      : value,
  );
}
