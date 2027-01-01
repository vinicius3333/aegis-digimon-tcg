import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardColor, CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(request: SuggestCustomScriptRequest) {
  const { isComplete, script } = await suggestScript({ index, request });
  expect(isComplete).toBe(true);
  return { ...request, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

type Match = ReturnType<typeof setupCustomScriptMatch>;
type ListParams = { match: Match; cards: readonly { cardId: string }[] };

function listKeys({ match, cards }: ListParams): string[] {
  const keys = Object.entries(match.cardIds);
  return cards.map(({ cardId }) => keys.find(([, id]) => id === cardId)?.[0] ?? cardId).sort();
}

function listField({ match, seat = 0 }: { match: Match; seat?: 0 | 1 }): string[] {
  return listKeys({ match, cards: match.state.players[seat]!.battleArea.map(({ topCard }) => topCard) });
}

async function activate({ match, effectJson, instanceId }: { match: Match; effectJson: string; instanceId: string }) {
  const [effect] = JSON.parse(effectJson) as { effectKey: string }[];
  expect(
    match.engine.applyIntent(0, {
      type: "activateEffect",
      sourceInstanceId: instanceId,
      effectKey: effect!.effectKey,
    }),
  ).toEqual({ ok: true });
  await match.resolve();
}

async function activateFromHand(match: Match): Promise<void> {
  await match.ready();
  const { activatableEffectsJson: effectJson, instanceId } = match.inst("source");
  await activate({ match, effectJson, instanceId });
}

async function deleteByEffect({ match, alias }: { match: Match; alias: string }): Promise<void> {
  await match.ready();
  await advance(match.engine).verb.deletePermanent([match.perm(alias).permanentId], "byEffect");
  await match.resolve();
}

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const option = { kind: CardKind.Option, dp: undefined, level: undefined };
const harbor = { name: "Tidemon", types: ["Harbor"], level: 3, dp: 4000 };
const stranger = { name: "Stonemon", types: ["Stranger"], level: 4, dp: 5000 };
const keeper = { ...tamer, name: "Pier Keeper" };

describe("effects that look at the card that paid, in a real match", () => {
  it.each([
    { autoDeclineOptional: false, dp: 7000, trash: ["harbor"] },
    { autoDeclineOptional: true, dp: 3000, trash: [] },
  ])("adds the trashed card's DP, declined $autoDeclineOptional", async ({ autoDeclineOptional, dp, trash }) => {
    const source = await readCard({
      effectText:
        "[On Play] By trashing 1 [Harbor] trait Digimon card in your hand, add the trashed card's DP to this Digimon for the turn.",
    });
    const match = setupCustomScriptMatch({
      autoDeclineOptional,
      cards: { source, harbor, stranger },
      board: (ids) => ({ 0: { hand: [{ card: ids.source, as: "play" }, ids.stranger, ids.harbor] }, 1: {} }),
    });
    await match.play("play");
    const [player] = match.state.players;
    expect(player!.battleArea[0]!.currentDP).toBe(dp);
    expect(listKeys({ match, cards: player!.trash })).toEqual(trash);
  });

  it.each([
    { own: [CardColor.Red], paid: CardColor.Blue, autoDeclineOptional: false, drawn: 2 },
    { own: [CardColor.Red], paid: CardColor.Red, autoDeclineOptional: false, drawn: 0 },
    { own: [CardColor.Red, CardColor.Green], paid: CardColor.Red, autoDeclineOptional: true, drawn: 0 },
  ])(
    "draws $drawn with colors $own after offering color $paid, declined $autoDeclineOptional",
    async ({ own, paid, autoDeclineOptional, drawn }) => {
      const source = await readCard({
        effectText:
          "[On Play] Gain 1 memory. Then, you may trash 1 card in your hand to treat this Digimon as also having the colors of the trashed card for the turn. Then, if this Digimon has 2 or more colors, <Draw 2>.",
      });
      const match = setupCustomScriptMatch({
        autoDeclineOptional,
        cards: { source: { ...source, colors: own }, paid: { ...stranger, colors: [paid] }, stranger },
        board: (ids) => ({
          0: { hand: [{ card: ids.source, as: "play" }, ids.paid], deck: Array<string>(4).fill(ids.stranger) },
          1: {},
        }),
      });
      await match.play("play");
      expect(match.state.players[0]!.deck).toHaveLength(4 - drawn);
    },
  );

  it.each([
    { offered: ["bluePier", "redPier", "redOther"], played: ["ally", "redPier", "source"], memory: 7 },
    { offered: ["blueSpell", "redSpell"], played: ["ally", "source"], memory: 9 },
    { offered: ["bluePier", "redOther"], played: ["ally", "source"], memory: 7 },
  ] as const)("plays or uses only a card of the deleted Digimon's color from $offered", async (expected) => {
    const source = await readCard({
      effectText:
        "[On Play] By deleting 1 of your [Harbormon], you may play or use 1 card with the same color as the deleted Digimon and [Piermon] in its text from your trash without paying the cost.",
    });
    const spell = await readCard({ optionEffectText: "[Main] Gain 2 memory." });
    const match = setupCustomScriptMatch({
      memory: 10,
      cards: {
        source: { ...source, colors: [CardColor.Yellow] },
        harbormon: { ...harbor, name: "Harbormon" },
        ally: { ...stranger, colors: [CardColor.Red, CardColor.Blue] },
        redPier: { ...stranger, name: "Piermon" },
        bluePier: { ...stranger, name: "Piermon", colors: [CardColor.Blue] },
        redOther: stranger,
        redSpell: { ...option, ...spell, name: "Piermon Call" },
        blueSpell: { ...option, ...spell, name: "Piermon Call", colors: [CardColor.Blue] },
      },
      board: (ids) => ({
        0: {
          battleArea: [ids.harbormon, ids.ally],
          hand: [{ card: ids.source, as: "play" }],
          trash: expected.offered.map((key) => ids[key]),
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(listField({ match })).toEqual(expected.played);
    expect(match.state.memory).toBe(expected.memory);
  });

  it.each([
    { paid: "harbormon", returned: ["harbormon", "source"] },
    { paid: "stranger", returned: ["source"] },
  ] as const)("plays [Harbormon] later only when $paid paid by name", async ({ paid, returned }) => {
    const source = await readCard({
      effectText:
        "[On Play] By deleting 1 of your other Digimon, delete 1 of your opponent's Digimon whose level is less than or equal. If one of your Digimon with [Harbor] in its name was deleted by this effect, at the end of your opponent's turn, play 1 [Harbormon] from your trash without paying the cost.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, harbormon: { ...harbor, name: "Harbormon", level: 4 }, stranger },
      board: (ids) => ({
        0: {
          battleArea: [ids[paid]],
          hand: [{ card: ids.source, as: "play" }],
          trash: [ids.harbormon],
          deck: Array<string>(4).fill(ids.stranger),
        },
        1: { battleArea: [ids.stranger], deck: Array<string>(4).fill(ids.stranger) },
      }),
    });
    await match.play("play");
    expect(listField({ match, seat: 1 })).toEqual([]);
    expect(listField({ match })).toEqual(["source"]);
    await advance(match.engine).runTurn(0);
    expect(listField({ match })).toEqual(["source"]);
    match.state.turnSeat = 1;
    match.state.memory = 3;
    await advance(match.engine).runTurn(1);
    await match.resolve();
    expect(listField({ match })).toEqual(returned);
  });
});

describe("digivolving a card that a cost prepared, in a real match", () => {
  it.each([
    {
      sentence:
        "By placing 1 [Harbormon] and [Dockmon] from your trash under 1 of your [Pier Keeper]s, digivolve it into this card as if that card is a level 4 red Digimon for a digivolution cost of 3.",
      memory: 2,
    },
    {
      sentence:
        "Place 1 [Harbormon] and 1 [Dockmon] from your trash under 1 of your [Pier Keeper] cards in any order and digivolve into this card as if the Tamer is a level 4 red Digimon for the digivolution cost.",
      memory: 1,
    },
  ])("turns a Tamer into this card: $sentence", async ({ sentence, memory }) => {
    const source = await readCard({ effectText: `[Hand] [Main] ${sentence}` });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...source, level: 5, evoCosts: [{ color: CardColor.Red, level: 4, memoryCost: 4 }] },
        harbormon: { ...harbor, name: "Harbormon" },
        dockmon: { ...harbor, name: "Dockmon" },
        keeper,
        stranger,
      },
      board: (ids) => ({
        0: {
          battleArea: [ids.keeper],
          hand: [{ card: ids.source, as: "source" }],
          trash: [ids.harbormon, ids.stranger, ids.dockmon],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await activateFromHand(match);
    const [player] = match.state.players;
    expect(listField({ match })).toEqual(["source"]);
    expect(listKeys({ match, cards: player!.battleArea[0]!.stack })).toEqual(
      expect.arrayContaining(["dockmon", "harbormon", "keeper"]),
    );
    expect(listKeys({ match, cards: player!.trash })).toEqual(["stranger"]);
    expect(match.state.memory).toBe(memory);
  });

  it.each([
    { faceDown: 1, top: "piermon", memory: 4 },
    { faceDown: 0, top: "dockmon", memory: 7 },
  ])("pays both halves of a nested cost with $faceDown face-down cards", async ({ faceDown, top, memory }) => {
    const source = await readCard({
      effectText:
        "[On Play] By trashing 1 bottom face-down card from under any of your Tamers and placing 1 each of level 4 and level 5 [Harbor] trait Digimon cards from your trash as 1 of your [Dockmon]'s bottom digivolution cards, it may digivolve into [Piermon] in the hand or trash, ignoring level and with the cost reduced by 1.",
    });
    const match = setupCustomScriptMatch({
      memory: 10,
      cards: {
        source,
        dockmon: { ...stranger, name: "Dockmon", level: 3 },
        piermon: {
          ...stranger,
          name: "Piermon",
          level: 6,
          evoCosts: [{ color: CardColor.Red, level: 5, memoryCost: 4 }],
        },
        four: { ...harbor, level: 4 },
        five: { ...harbor, level: 5 },
        keeper,
        stranger,
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.dockmon, as: "host" },
            { card: ids.keeper, under: Array(faceDown).fill({ card: ids.stranger, faceUp: false }) },
          ],
          hand: [{ card: ids.source, as: "play" }, ids.piermon],
          trash: [ids.four, ids.five],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    const host = match.perm("host");
    expect(listKeys({ match, cards: [host.topCard] })).toEqual([top]);
    expect(match.state.memory).toBe(memory);
    expect(match.state.players[0]!.trash).toHaveLength(faceDown === 1 ? 1 : 2);
  });

  it("places the Tamer with both cards, digivolves and strengthens only that Digimon", async () => {
    const source = await readCard({
      effectText:
        "[Main] By placing this Tamer along with 1 each of [Dockmon] and [Piermon] from your trash under one of your [Harbormon] in any order as its bottom digivolution cards, you may digivolve that Digimon into a [Quaymon] in your hand for its cost, ignoring its level. The Digimon that digivolved with this effect gets +2000 DP for the turn.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...tamer, ...source },
        harbormon: { ...harbor, name: "Harbormon" },
        dockmon: { ...harbor, name: "Dockmon" },
        piermon: { ...harbor, name: "Piermon" },
        quaymon: {
          ...harbor,
          name: "Quaymon",
          level: 6,
          dp: 11_000,
          evoCosts: [{ color: CardColor.Red, level: 5, memoryCost: 4 }],
        },
        stranger,
      },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source" },
            { card: ids.harbormon, as: "host" },
            { card: ids.stranger, as: "idle" },
          ],
          hand: [ids.quaymon],
          trash: [ids.dockmon, ids.piermon],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.ready();
    const placed = match.perm("source");
    await activate({
      match,
      effectJson: JSON.stringify(observe(match.engine).activatableEffects(placed)),
      instanceId: placed.topCard.instanceId,
    });
    const host = match.perm("host");
    expect(listField({ match })).toEqual(["quaymon", "stranger"]);
    expect(listKeys({ match, cards: host.stack })).toEqual(
      expect.arrayContaining(["dockmon", "harbormon", "piermon", "source"]),
    );
    expect([host.currentDP, match.perm("idle").currentDP, match.state.memory]).toEqual([13_000, 5000, 1]);
  });
});

describe("two linked actions behind one choice, in a real match", () => {
  it.each([
    { autoDeclineOptional: false, rivals: 0, memory: 4, hand: 0 },
    { autoDeclineOptional: true, rivals: 1, memory: 5, hand: 1 },
  ])("suspends and attacks, or does neither: declined $autoDeclineOptional", async (expected) => {
    const source = await readCard({
      effectText:
        "[Hand] [Main] By paying 1 cost and placing this card as 1 of your level 5 or higher Digimon's bottom digivolution card, you may suspend 1 of your opponent's Digimon and attack an opponent's Digimon with the Digimon this was placed under.",
    });
    const match = setupCustomScriptMatch({
      autoDeclineOptional: expected.autoDeclineOptional,
      cards: { source, host: { ...stranger, level: 5, dp: 9000 }, stranger },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.host, as: "host" }], hand: [{ card: ids.source, as: "source" }] },
        1: { battleArea: [ids.stranger] },
      }),
    });
    await activateFromHand(match);
    await advance(match.engine).finishAttack();
    await match.resolve();
    expect(match.state.players[1]!.battleArea).toHaveLength(expected.rivals);
    expect(match.state.players[0]!.hand).toHaveLength(expected.hand);
    expect(match.perm("host").isSuspended).toBe(!expected.autoDeclineOptional);
    expect(match.state.memory).toBe(expected.memory);
  });

  it.each([
    { autoDeclineOptional: false, field: ["harbor", "keeper"], under: 2, trash: ["source", "stranger"] },
    {
      autoDeclineOptional: true,
      field: ["keeper"],
      under: 0,
      trash: ["harbor", "harbor", "harbor", "source", "stranger"],
    },
  ])("saves its own digivolution cards, declined $autoDeclineOptional", async (expected) => {
    const source = await readCard({
      effectText:
        "[All Turns] When this Digimon would leave the battle area, from this Digimon's digivolution cards, you may place up to 2 [Harbor] trait Digimon cards under 1 of your Tamers and play 1 such card without paying the cost.",
    });
    const match = setupCustomScriptMatch({
      autoDeclineOptional: expected.autoDeclineOptional,
      cards: { source, harbor, stranger, keeper },
      board: (ids) => ({
        0: {
          battleArea: [
            { card: ids.source, as: "source", under: [ids.harbor, ids.stranger, ids.harbor, ids.harbor] },
            { card: ids.keeper, as: "keeper" },
          ],
        },
        1: {},
      }),
    });
    await deleteByEffect({ match, alias: "source" });
    expect(listField({ match })).toEqual(expected.field);
    expect(match.perm("keeper").stack.filter(({ cardId }) => cardId === match.cardIds.harbor)).toHaveLength(
      expected.under,
    );
    expect(listKeys({ match, cards: match.state.players[0]!.trash })).toEqual(expected.trash);
  });
});

describe("limits, conditions and protection of unusual wordings, in a real match", () => {
  it("attacks an unsuspended Digimon with a Tamer that counts as a Digimon", async () => {
    const source = await readCard({
      effectText:
        "[On Play] For the turn, 1 of your [Pier Keeper]s is also treated as a 12000 DP Digimon, can't digivolve and gains <Rush>. Then, that Digimon may attack your opponent's Digimon. Your opponent's unsuspended Digimon can also be attacked with this effect.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper, stranger },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.keeper, as: "keeper" }], hand: [{ card: ids.source, as: "play" }] },
        1: { battleArea: [ids.stranger], security: [ids.stranger] },
      }),
    });
    await match.play("play");
    await advance(match.engine).finishAttack();
    await match.resolve();
    const attacker = match.perm("keeper");
    expect([attacker.isSuspended, attacker.currentDP]).toEqual([true, 12_000]);
    expect(observe(match.engine).isRestricted(attacker, "digivolve")).toBe(true);
    expect(match.state.players[1]!.battleArea).toHaveLength(0);
    expect(match.state.players[1]!.security).toHaveLength(1);
  });

  it.each([
    { suspended: 2, offered: "harbor", left: 0, memory: 7 },
    { suspended: 1, offered: "harbor", left: 1, memory: 7 },
    { suspended: 2, offered: "spell", left: 0, memory: 9 },
    { suspended: 1, offered: "spell", left: 1, memory: 7 },
  ] as const)("raises the cost limit of a $offered for $suspended suspended cards", async (expected) => {
    const source = await readCard({
      effectText:
        "[On Play] You may play or use 1 play cost or use cost 3 or lower [Harbor] trait card from your hand without paying the cost. For each suspended Digimon or Tamer, add 1 to the cost maximum.",
    });
    const spell = await readCard({ optionEffectText: "[Main] Gain 2 memory." });
    const match = setupCustomScriptMatch({
      memory: 10,
      cards: {
        source,
        harbor: { ...harbor, playCost: 5 },
        spell: { ...option, ...spell, types: ["Harbor"], playCost: 5 },
        stranger,
      },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ids[expected.offered]] },
        1: {
          battleArea: [
            ...Array.from({ length: expected.suspended }, () => ({ card: ids.stranger, suspended: true })),
            ids.stranger,
          ],
        },
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(expected.left);
    expect(match.state.memory).toBe(expected.memory);
  });

  it.each([
    { own: "twoColors", under: undefined, seat: 0, drawn: 1 },
    { own: "oneColor", under: "twoColors", seat: 0, drawn: 1 },
    { own: "oneColor", under: "otherColor", seat: 0, drawn: 0 },
    { own: "twoColors", under: "twoColors", seat: 1, drawn: 0 },
  ] as const)("draws $drawn for $own on top of $under, seat $seat", async ({ own, under, seat, drawn }) => {
    const source = await readCard({
      effectText:
        "[On Play] If you have a Digimon in play with 2 or more colors, or with 2 or more colors in one of its digivolution cards, <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source,
        oneColor: stranger,
        otherColor: { ...stranger, colors: [CardColor.Blue] },
        twoColors: { ...stranger, colors: [CardColor.Red, CardColor.Blue] },
      },
      board: (ids) => {
        const battleArea = [{ card: ids[own], under: under ? [ids[under]] : [] }];
        return {
          0: {
            hand: [{ card: ids.source, as: "play" }],
            deck: [ids.oneColor, ids.oneColor],
            ...(seat === 0 && { battleArea }),
          },
          1: seat === 1 ? { battleArea } : {},
        };
      },
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });

  it.each([
    { name: "Harbormon", links: 1, stays: true },
    { name: "Harbormon", links: 0, stays: false },
    { name: "Dockmon", links: 1, stays: false },
  ])("keeps $name with $links link cards: $stays", async ({ name, links, stays }) => {
    const source = await readCard({
      effectText:
        "[All Turns] When this [Harbormon] would leave the battle area, by trashing 1 of its link cards, it doesn't leave.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, name }, stranger },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "source", linked: Array<string>(links).fill(ids.stranger) }] },
        1: {},
      }),
    });
    await deleteByEffect({ match, alias: "source" });
    expect(listField({ match })).toEqual(stays ? ["source"] : []);
    expect(match.state.players[0]!.trash).toHaveLength(stays ? 1 : 1 + links);
  });

  it.each([
    { exit: "deleted", left: "keeper", drawn: 1 },
    { exit: "returned", left: "keeper", drawn: 1 },
    { exit: "returned", left: "stranger", drawn: 0 },
  ] as const)("draws $drawn when the $left is $exit", async ({ exit, left, drawn }) => {
    const source = await readCard({
      effectText: "[All Turns] When one of your Tamers is deleted or returned to the hand, <Draw 1>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper, stranger },
      board: (ids) => ({
        0: {
          battleArea: [ids.source, { card: ids.keeper, as: "keeper" }, { card: ids.stranger, as: "stranger" }],
          trash: [{ card: ids.keeper, as: "buried" }],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.ready();
    const { verb } = advance(match.engine);
    const { permanentId, topCard } = match.perm(left);
    await (exit === "deleted"
      ? verb.deletePermanent([permanentId], "byEffect")
      : verb.returnToHand([topCard.instanceId]));
    await match.resolve();
    expect(match.state.players[0]!.deck).toHaveLength(2 - drawn);
    await verb.returnToHand([match.inst("buried").instanceId]);
    await match.resolve();
    expect(match.state.players[0]!.deck).toHaveLength(2 - drawn);
  });
});

describe("leaving the battle area and playing for a while, in a real match", () => {
  it.each([
    { playCost: 5, played: ["dock"] },
    { playCost: 6, played: [] },
  ])("plays a card that costs 1 more than the leaving Digimon, offered $playCost", async ({ playCost, played }) => {
    const source = await readCard({
      effectText:
        "[All Turns] When any of your Digimon with [Harbor] in its name would leave the battle area, you may play 1 [Dock] trait Digimon card with a play cost 1 higher than that Digimon from your hand or trash without paying the cost.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...tamer, ...source },
        harbormon: { ...harbor, name: "Harbormon", playCost: 4 },
        dock: { ...stranger, types: ["Dock"], playCost },
      },
      board: (ids) => ({
        0: { battleArea: [ids.source, { card: ids.harbormon, as: "leaving" }], hand: [ids.dock] },
        1: {},
      }),
    });
    await deleteByEffect({ match, alias: "leaving" });
    expect(listField({ match })).toEqual([...played, "source"]);
    expect(listKeys({ match, cards: match.state.players[0]!.trash })).toEqual(["harbormon"]);
  });

  it.each([
    { partner: "blueFive", field: ["king", "source"] },
    { partner: "stranger", field: ["source"] },
  ] as const)("DNA digivolves the leaving Digimon with a $partner from the hand", async ({ partner, field }) => {
    const source = await readCard({
      effectText:
        "[All Turns] When one of your level 5 Digimon would leave the battle area other than by battle, that Digimon and a card in the hand may DNA digivolve into a Digimon card with [Harbor] in its name in the hand.",
    });
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...tamer, ...source },
        redFive: { ...stranger, level: 5 },
        blueFive: { ...stranger, level: 5, colors: [CardColor.Blue] },
        king: {
          ...harbor,
          name: "Harbor King",
          level: 6,
          effects: [],
          dnaDigivolveRequirement: [{ cost: 0, materials: [{ level: 5 }, { level: 5 }] }],
        },
        stranger,
      },
      board: (ids) => ({
        0: {
          battleArea: [ids.source, { card: ids.redFive, as: "leaving" }],
          hand: [ids[partner], ids.king],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await deleteByEffect({ match, alias: "leaving" });
    expect(listField({ match })).toEqual(field);
  });

  it.each([
    { trash: 1, security: 1 },
    { trash: 0, security: 0 },
  ])("moves the attack only to a Digimon that the opponent played from $trash cards", async ({ trash, security }) => {
    const source = await readCard({
      effectText:
        "[When Attacking] Your opponent plays 1 level 3 or lower Digimon card from their trash suspended without paying the cost. [On Play] effects on Digimon played by this effect don't activate. Then, you may switch the target of attack to that Digimon.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, dp: 9000 }, harbor, stranger },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "source" }] },
        1: { trash: [ids.stranger, ...Array<string>(trash).fill(ids.harbor)], security: [ids.harbor] },
      }),
    });
    await match.ready();
    expect(
      match.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: match.perm("source").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await advance(match.engine).finishAttack();
    await match.resolve();
    const [, opponent] = match.state.players;
    expect(opponent!.security).toHaveLength(security);
    expect(opponent!.battleArea).toHaveLength(0);
    expect(opponent!.trash).toHaveLength(2);
  });

  it("plays this card from the hand and deletes it when the turn ends", async () => {
    const source = await readCard({
      effectText:
        "[Hand] [Main] If you don't have any Digimon other than Digimon with [Harbor] in their texts, you may play this card with the play cost reduced by 2. At turn end, delete the Digimon this effect played.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, playCost: 4 }, harbormon: { ...harbor, name: "Harbormon" } },
      board: (ids) => ({
        0: {
          battleArea: [ids.harbormon],
          hand: [{ card: ids.source, as: "source" }],
          deck: [ids.harbormon, ids.harbormon],
        },
        1: { deck: [ids.harbormon, ids.harbormon] },
      }),
    });
    await activateFromHand(match);
    expect(listField({ match })).toEqual(["harbormon", "source"]);
    expect(match.state.memory).toBe(3);
    await advance(match.engine).runTurn(0);
    expect(listField({ match })).toEqual(["harbormon"]);
  });
});
