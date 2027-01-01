import { describe, expect, it, vi } from "vitest";
import { authorTexts } from "#api/customCards/formats/authorTexts";
import { checkAuthorFormats } from "#api/customCards/formats/checkAuthorFormats";
import { FormatSupport } from "#api/customCards/formats/FormatCheck";
import { listUnreadTexts } from "#api/customCards/formats/listUnreadTexts";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

vi.setConfig({ testTimeout: 120_000 });

async function readRules(request: (typeof authorTexts)[number]["written"]): Promise<unknown> {
  const { script, isComplete } = await suggestScript({ index: await getSuggestionIndex(), request });
  expect(isComplete).toBe(true);
  return JSON.parse(script ?? "null", (key, value: unknown) =>
    key === "raw" || key === "effectTextPart" ? undefined : value,
  );
}

describe("texts that authors write in their own words", () => {
  it("reads every listed text, and keeps its rules when names and numbers change", async () => {
    const checks = await checkAuthorFormats();
    expect(checks.filter(({ support }) => support === FormatSupport.NONE.value)).toEqual([]);
    expect(checks.flatMap(({ variations }) => variations).filter(({ isFaithful }) => !isFaithful)).toEqual([]);
  });

  it.each(authorTexts.flatMap(({ written, printed }) => (printed ? [{ written, printed }] : [])))(
    "gives the script of the printed wording: $written",
    async ({ written, printed }) => {
      expect(await readRules(written)).toEqual(await readRules(printed));
    },
  );

  it("lists only the sentences that nobody taught it, the most used first", async () => {
    const unread = "[On Play] Sing a song for 2 minutes.";
    const rare = "[On Play] Dance.";
    const token = "[On Play] Play 1 [Foam] Token.";
    expect(
      await listUnreadTexts([
        { effectText: `${rare}\n[On Play] <Draw 1>.` },
        { effectText: unread },
        { inheritedEffectText: unread, effectText: unread },
        { effectText: token },
        { name: "Foam", isToken: true },
      ]),
    ).toEqual([`2\teffect\t${unread}`, `1\teffect\t${rare}`, `1\tinherited\t${unread}`]);
  });
});
