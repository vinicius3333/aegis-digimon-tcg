import { checkOfficialFormat } from "#api/customCards/formats/checkOfficialFormat";
import type { FormatCheck } from "#api/customCards/formats/FormatCheck";
import { listAuthorFormats } from "#api/customCards/formats/listAuthorFormats";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";

export async function checkAuthorFormats(): Promise<FormatCheck[]> {
  const index = await getSuggestionIndex();
  const checks: FormatCheck[] = [];
  for (const format of listAuthorFormats(index)) {
    checks.push(await checkOfficialFormat({ index, format }));
  }
  return checks;
}
