import { CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

const OFFICIAL_TAMER = "BT1-085";
const OFFICIAL_APPMON = "BT21-009";
const OFFICIAL_PLUG = "BT21-070";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(texts: { effectText?: string; linkEffectText?: string }) {
  const { isComplete, script } = await suggestScript({ index, request: texts });
  expect(isComplete).toBe(true);
  return { ...texts, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

type Match = ReturnType<typeof setupCustomScriptMatch>;

function link(match: Match) {
  return match.engine.applyIntent(0, {
    type: "linkCard",
    instanceId: match.inst("plug").instanceId,
    targetPermanentId: match.perm("host").permanentId,
  });
}

describe("a Tamer card with Link", () => {
  const facts = {
    kind: CardKind.Tamer,
    dp: undefined,
    linkDp: 2000,
    linkRequirementText: "[Link] [Appmon] trait: Cost 1",
  };

  it.each(["hand", "battle area"])("gives its link DP and effect to a Digimon from the %s", async (zone) => {
    const plug = await readCard({
      linkEffectText: "[All Turns] This Digimon gains <Blocker>.\n[When Linking] <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { plug: { ...plug, ...facts }, plain: {} },
      board: (ids) => {
        const card = { card: ids.plug, as: "plug" };
        const host = { card: OFFICIAL_APPMON, as: "host" };
        return {
          0: {
            battleArea: zone === "hand" ? [host] : [host, { card: ids.plug, as: "field" }],
            hand: zone === "hand" ? [card] : [],
            deck: [ids.plain, ids.plain],
          },
        };
      },
    });
    await match.ready();
    const host = match.perm("host");
    const printedDp = host.currentDP;
    const { instanceId } = zone === "hand" ? match.inst("plug") : match.perm("field").topCard;
    const intent = { type: "linkCard", instanceId, targetPermanentId: host.permanentId } as const;
    expect(match.engine.applyIntent(0, intent)).toEqual({ ok: true });
    await match.resolve();
    expect(host.linked.map((card) => card.instanceId)).toEqual([instanceId]);
    expect(host.currentDP).toBe(printedDp + 2000);
    expect(observe(match.engine).hasKeyword(host, "Blocker")).toBe(true);
    expect(match.state.players[0]!.battleArea).toHaveLength(1);
    expect(match.state.players[0]!.hand).toHaveLength(1);
  });

  it("is refused by a Tamer that its requirement does not name", async () => {
    const match = setupCustomScriptMatch({
      cards: { plug: facts, host: { kind: CardKind.Tamer, dp: undefined, types: ["Appmon"] } },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.host, as: "host" }], hand: [{ card: ids.plug, as: "plug" }] },
      }),
    });
    await match.ready();
    expect(link(match)).toEqual({ ok: false, reason: "illegal-target" });
    expect(match.perm("host").linked).toHaveLength(0);
  });
});

describe("a Link card whose requirement names Tamers", () => {
  const facts = { linkDp: 2000, linkRequirementText: "[Link] [Relay] trait Tamer: Cost 1" };
  const relayTamer = { kind: CardKind.Tamer, dp: undefined, types: ["Relay"] };

  it("links to that Tamer, whose own effect sees it", async () => {
    const host = await readCard({ effectText: "[Your Turn] When this Tamer gets linked, <Draw 1>." });
    const plug = await readCard({ linkEffectText: "[Your Turn] All of your Digimon get +1000 DP." });
    const match = setupCustomScriptMatch({
      cards: { host: { ...host, ...relayTamer }, plug: { ...plug, ...facts }, plain: {} },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.host, as: "host" },
            { card: ids.plain, as: "ally" },
          ],
          hand: [{ card: ids.plug, as: "plug" }],
          deck: [ids.plain, ids.plain],
        },
      }),
    });
    await match.ready();
    const allyDp = match.perm("ally").currentDP;
    expect(link(match)).toEqual({ ok: true });
    await match.resolve();
    expect(match.perm("host").linked).toHaveLength(1);
    expect(match.perm("host").currentDP).toBe(0);
    expect(match.perm("ally").currentDP).toBe(allyDp + 1000);
    expect(match.state.players[0]!.hand).toHaveLength(1);
  });

  it.each([
    ["a Digimon with that trait", { types: ["Relay"] }, "link-requirement-unmet"],
    ["a Tamer without that trait", { kind: CardKind.Tamer, dp: undefined }, "illegal-target"],
  ])("is refused by %s", async (_, host, reason) => {
    const match = setupCustomScriptMatch({
      cards: { host, plug: facts },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.host, as: "host" }], hand: [{ card: ids.plug, as: "plug" }] },
      }),
    });
    await match.ready();
    expect(link(match)).toEqual({ ok: false, reason });
  });

  it("is offered by an effect only to the Tamers it names", async () => {
    const source = await readCard({
      effectText: "[On Play] Link 1 card from your hand to 1 of your Digimon or Tamers without paying the cost.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...source, playCost: 0 },
        host: relayTamer,
        other: { kind: CardKind.Tamer, dp: undefined },
        plug: facts,
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.other, as: "other" },
            { card: ids.host, as: "host" },
          ],
          hand: [
            { card: ids.source, as: "source" },
            { card: ids.plug, as: "plug" },
          ],
        },
      }),
    });
    await match.ready();
    expect(match.engine.applyIntent(0, { type: "playCard", instanceId: match.inst("source").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => match.perm("host").linked.length === 1);
    expect(match.perm("other").linked).toHaveLength(0);
  });

  it("goes to the trash with a linked Tamer that is deleted", async () => {
    const remover = await readCard({ effectText: "[On Play] Delete 1 of your Tamers." });
    const match = setupCustomScriptMatch({
      cards: { remover: { ...remover, playCost: 0 }, host: relayTamer, plug: facts },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.host, as: "host" }],
          hand: [
            { card: ids.remover, as: "remover" },
            { card: ids.plug, as: "plug" },
          ],
        },
      }),
    });
    await match.ready();
    expect(link(match)).toEqual({ ok: true });
    await match.resolve();
    match.engine.applyIntent(0, { type: "playCard", instanceId: match.inst("remover").instanceId });
    await match.resolve();
    expect(match.state.players[0]!.trash).toHaveLength(2);
  });
});

it("trashes an official Link card that ends up on a Tamer with the trait it asks for", async () => {
  const match = setupCustomScriptMatch({
    cards: { host: { kind: CardKind.Tamer, dp: undefined, types: ["Appmon"] }, plain: {} },
    board: (ids) => ({
      0: {
        battleArea: [{ card: ids.host, as: "host", linked: [OFFICIAL_APPMON] }],
        hand: [{ card: ids.plain, as: "plain" }],
      },
    }),
  });
  await match.play("plain");
  expect(match.perm("host").linked).toHaveLength(0);
  expect(match.state.players[0]!.trash.map(({ cardId }) => cardId)).toEqual([OFFICIAL_APPMON]);
});

it("keeps official Link cards off Tamers", async () => {
  const match = setupCustomScriptMatch({
    cards: { plain: {} },
    board: () => ({
      0: { battleArea: [{ card: OFFICIAL_TAMER, as: "host" }], hand: [{ card: OFFICIAL_PLUG, as: "plug" }] },
    }),
  });
  await match.ready();
  expect(link(match)).toEqual({ ok: false, reason: "illegal-target" });
});
