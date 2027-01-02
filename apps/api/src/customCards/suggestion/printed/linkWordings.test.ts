import { beforeAll, describe, expect, it, vi } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
});

async function readEffect(effectText: string) {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  return isComplete && script !== null ? (JSON.parse(script) as ScriptPiece).effects[0] : undefined;
}

const self = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const tamer = { filter: { controller: "mine", kind: ["Tamer"] }, count: 1 };
const digimon = { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 };
const appmon = { controller: "mine", kind: ["Digimon"], nameOrTrait: [{ match: "trait", tokens: ["Appmon"] }] };
const cost = "without paying the cost";

describe("reading links that involve Tamers", () => {
  it.each([
    [`You may link this Tamer to 1 of your Digimon ${cost}.`, { target: self, recipient: digimon, payCost: false }],
    ["You may link this Tamer to 1 of your Digimon.", { target: self, recipient: digimon }],
    [
      `You may link this Tamer to 1 of your other Tamers ${cost}.`,
      { target: self, recipient: { ...tamer, filter: { ...tamer.filter, excludeSelf: true } }, payCost: false },
    ],
    [
      `You may link 1 [Appmon] trait Digimon card from your hand to this Tamer ${cost}.`,
      { target: { filter: appmon, count: 1 }, from: ["hand"], payCost: false },
    ],
    [
      "You may link 1 [Appmon] trait Digimon card from your hand to 1 of your Tamers with the cost reduced by 1.",
      { target: { filter: appmon, count: 1 }, from: ["hand"], recipient: tamer, costDelta: -1 },
    ],
    [
      `You may link 1 [Appmon] trait Digimon card from your hand to 1 of your Digimon or Tamers ${cost}.`,
      {
        target: { filter: appmon, count: 1 },
        from: ["hand"],
        recipient: { filter: { controller: "mine", kind: ["Digimon", "Tamer"] }, count: 1 },
        payCost: false,
      },
    ],
  ])("%s", async (sentence, link) => {
    expect((await readEffect(`[On Play] ${sentence}`))?.actions).toEqual([{ kind: "Link", ...link, optional: true }]);
  });

  it.each(["Digimon to 1 of your Digimon", "Tamer to 1 of your Tamers"])(
    "leaves a card that links to itself unread: this %s",
    async (link) => {
      expect(await readEffect(`[On Play] You may link this ${link} ${cost}.`)).toBeUndefined();
    },
  );

  it.each(["Digimon", "Tamer"])("plays a card from the link cards of this %s", async (kind) => {
    const effect = await readEffect(`[On Play] You may play 1 Tamer card from this ${kind}'s link cards ${cost}.`);
    expect(effect?.actions).toMatchObject([
      { kind: "PlayWithoutCost", target: { filter: { hostFilter: { isSelfRef: true } } }, from: ["linked"] },
    ]);
  });

  it.each([
    ["this Digimon is linked", 1],
    ["this Tamer is linked", 1],
    ["this Tamer has a link card", 1],
    ["this Tamer has 2 or more link cards", 2],
  ])("applies a change while %s", async (condition, value) => {
    const effect = await readEffect(`[All Turns] While ${condition}, all of your Digimon get +1000 DP.`);
    expect(effect?.actions).toMatchObject([{ kind: "Aura", while: { kind: "selfLinkCountAtLeast", value } }]);
  });

  it("raises the link limit of a Tamer with no timing printed", async () => {
    expect(await readEffect("This Tamer gains <Link +1>.")).toMatchObject({
      trigger: "Static",
      keywords: [{ keyword: "Link", amount: 1 }],
    });
  });
});
