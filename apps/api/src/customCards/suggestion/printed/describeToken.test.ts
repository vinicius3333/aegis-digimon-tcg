import { tokenDefinitions } from "@aegis/shared/cards/tokens";
import { expect, it, vi } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

vi.setConfig({ testTimeout: 120_000 });

const unprintedName = "SelfDeleteFamiliar Token";
const tokenNames = tokenDefinitions
  .map(({ nameEn }) => nameEn)
  .filter((name) => name !== unprintedName)
  .map((name) => name.replace(/ Token$/, ""));

it.each(tokenNames)("reads a new sentence that plays the official [%s] Token", async (name) => {
  const effectText = `[On Play] If you have 7 or more cards in your hand, play 1 [${name}] Token.`;
  const { isComplete, script } = await suggestScript({ index: await getSuggestionIndex(), request: { effectText } });

  expect(isComplete).toBe(true);
  expect(script).toContain('"PlayToken"');
});
