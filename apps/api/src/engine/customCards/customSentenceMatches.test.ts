import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { CustomCardFacts } from "@aegis/shared/customCards/CustomCardFacts";
import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import type { SeatSpec } from "#api/engine/scenario/types";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const option = { kind: CardKind.Option, dp: undefined, level: undefined };
const cards = {
  harbor: { types: ["Harbor"], level: 3, dp: 3000 },
  stranger: { types: ["Stranger"], level: 4, dp: 5000 },
  keeper: tamer,
  spell: {
    ...option,
    types: ["Harbor"],
    effects: [{ trigger: "Main", actions: [{ kind: "GainMemory", amount: 2 }] }],
  },
  captain: { ...tamer, types: ["Appmon"], playCost: 4 },
  plug: { types: ["Harbor"], linkDp: 2000, linkRequirementText: "[Link] [Stranger] trait: Cost 1" },
};

type CardIds = Record<keyof typeof cards | "source", string>;
type MatchParams = {
  text: SuggestCustomScriptRequest;
  facts?: Partial<CustomCardFacts>;
  own?: (ids: CardIds) => SeatSpec;
  opponent?: (ids: CardIds) => SeatSpec;
  autoDeclineOptional?: boolean;
  preferOptionIndex?: number;
};
type Match = Awaited<ReturnType<typeof prepareMatch>>;
type AttackParams = { match: Match; seat: 0 | 1; attacker: string; target?: string };

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function prepareMatch({ text, facts, own, opponent, ...options }: MatchParams) {
  const { isComplete, script } = await suggestScript({ index, request: text });
  expect(isComplete).toBe(true);
  const { effects } = JSON.parse(script ?? "{}") as ScriptPiece;
  return setupCustomScriptMatch({
    ...options,
    cards: { source: { playCost: 3, ...facts, ...text, effects }, ...cards },
    board: (ids) => ({ 0: own?.(ids) ?? {}, 1: opponent?.(ids) ?? {} }),
  });
}

async function playSource({ own, ...params }: MatchParams): Promise<Match> {
  const match = await prepareMatch({
    ...params,
    own: (ids) => {
      const side = own?.(ids) ?? {};
      return { ...side, hand: [{ card: ids.source, as: "play" }, ...(side.hand ?? [])] };
    },
  });
  await match.play("play");
  return match;
}

async function declareAttack({ match, seat, attacker, target }: AttackParams): Promise<void> {
  await match.ready();
  match.state.turnSeat = seat;
  await advance(match.engine).recompute();
  expect(
    match.engine.applyIntent(seat, {
      type: "attack",
      attackerPermanentId: match.perm(attacker).permanentId,
      target: target ? { kind: "permanent", permanentId: match.perm(target).permanentId } : { kind: "player" },
    }),
  ).toEqual({ ok: true });
  await advance(match.engine).finishAttack();
  await match.resolve();
}

function refuseSelections({ match, seat }: { match: Match; seat: 0 | 1 }): void {
  const applyIntent = match.engine.applyIntent.bind(match.engine);
  vi.spyOn(match.engine, "applyIntent").mockImplementation((answering, intent) => {
    const isSelection =
      answering === seat && intent.type === "respondDecision" && intent.response.kind === "selectCards";
    return applyIntent(
      answering,
      isSelection ? { ...intent, response: { kind: "selectCards", instanceIds: [] } } : intent,
    );
  });
}

function listCards(match: Match, held: Iterable<{ cardId: string }>): string[] {
  const keys = new Map(Object.entries(match.cardIds).map(([key, cardId]) => [cardId, key]));
  return [...held].map(({ cardId }) => keys.get(cardId) ?? cardId);
}

function listField(match: Match, seat: 0 | 1): string[] {
  return listCards(
    match,
    match.state.players[seat]!.battleArea.map(({ topCard }) => topCard),
  );
}

describe("reveals and searches written by players, in a real match", () => {
  it.each([
    { preferOptionIndex: 0, hand: ["harbor"], under: [] },
    { preferOptionIndex: 1, hand: [], under: ["harbor"] },
  ])("adds the revealed card or places it under the source: choice $preferOptionIndex", async (choice) => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Reveal the top 3 cards of your deck. Add 1 [Harbor] trait card among them to the hand or place it as this Digimon's bottom digivolution card. Return the rest to the bottom of the deck.",
      },
      own: (ids) => ({ deck: [ids.stranger, ids.harbor, ids.keeper, ids.spell] }),
      preferOptionIndex: choice.preferOptionIndex,
    });
    const [player] = match.state.players;
    expect(listCards(match, player!.hand)).toEqual(choice.hand);
    expect(listCards(match, player!.battleArea[0]!.stack)).toEqual(choice.under);
    expect(listCards(match, player!.deck)[0]).toBe("spell");
    expect(listCards(match, player!.deck).slice(1).sort()).toEqual(["keeper", "stranger"]);
  });

  it.each([
    { revealed: "harbor", field: ["source", "harbor"], memory: 2, trash: [] },
    { revealed: "spell", field: ["source"], memory: 4, trash: ["spell"] },
  ] as const)("plays or uses the revealed $revealed", async ({ revealed, field, memory, trash }) => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Reveal the top 3 cards of your deck. You may play or use 1 [Harbor] trait card among them without paying the cost. Return the rest to the bottom of the deck.",
      },
      own: (ids) => ({ deck: [ids.stranger, ids[revealed], ids.stranger, ids.keeper] }),
    });
    expect(listField(match, 0)).toEqual(field);
    expect(match.state.memory).toBe(memory);
    expect(listCards(match, match.state.players[0]!.trash)).toEqual(trash);
    expect(match.state.players[0]!.deck).toHaveLength(3);
  });

  it("places a revealed card under the source", async () => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Reveal the top 2 cards of your deck. Place 1 [Harbor] trait card among them as this Digimon's bottom digivolution card. Trash the rest.",
      },
      own: (ids) => ({ deck: [ids.harbor, ids.stranger, ids.keeper] }),
    });
    const [player] = match.state.players;
    expect(listCards(match, player!.battleArea[0]!.stack)).toEqual(["harbor"]);
    expect(listCards(match, player!.trash)).toEqual(["stranger"]);
  });

  it("places a revealed card at the bottom of the security stack", async () => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Reveal the top 2 cards of your deck. Place 1 [Harbor] trait card among them at the bottom of your security stack. Trash the rest.",
      },
      own: (ids) => ({ deck: [ids.harbor, ids.stranger], security: [ids.keeper, ids.keeper] }),
    });
    const [player] = match.state.players;
    expect(listCards(match, player!.security)).toEqual(["keeper", "keeper", "harbor"]);
    expect(listCards(match, player!.trash)).toEqual(["stranger"]);
  });

  it("trashes one revealed card and adds every other one", async () => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Reveal the top 3 cards of your deck. Trash 1 Option card among them. Add the rest to the hand.",
      },
      own: (ids) => ({ deck: [ids.harbor, ids.spell, ids.stranger, ids.keeper] }),
    });
    const [player] = match.state.players;
    expect(listCards(match, player!.trash)).toEqual(["spell"]);
    expect(listCards(match, player!.hand).sort()).toEqual(["harbor", "stranger"]);
    expect(listCards(match, player!.deck)).toEqual(["keeper"]);
  });

  it.each([
    { held: "harbor", hand: ["harbor"], security: 2 },
    { held: "stranger", hand: [], security: 2 },
  ] as const)("recovers only for a card found in security: $held", async ({ held, hand, security }) => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Search your security stack. You may add 1 [Harbor] trait card among it to your hand. If you did, <Recovery +1 (Deck)>. Then, shuffle your security stack.",
      },
      own: (ids) => ({ deck: [ids.keeper, ids.keeper], security: [ids.stranger, ids[held]] }),
    });
    const [player] = match.state.players;
    expect(listCards(match, player!.hand)).toEqual(hand);
    expect(player!.security).toHaveLength(security);
    expect(player!.deck).toHaveLength(2 - hand.length);
  });
});

describe("costs, choices and limits written by players, in a real match", () => {
  it.each([
    { held: 1, autoDeclineOptional: false, drawn: 1, memory: 3 },
    { held: 1, autoDeclineOptional: true, drawn: 0, memory: 2 },
    { held: 0, autoDeclineOptional: false, drawn: 0, memory: 2 },
  ])(
    "keeps 'Then' behind the cost with $held cards to pay, declined $autoDeclineOptional",
    async ({ held, autoDeclineOptional, drawn, memory }) => {
      const match = await playSource({
        text: { effectText: "[On Play] By trashing 1 card in your hand, <Draw 1>. Then, gain 1 memory." },
        own: (ids) => ({ hand: Array<string>(held).fill(ids.stranger), deck: [ids.keeper, ids.keeper] }),
        autoDeclineOptional,
      });
      expect(match.state.players[0]!.deck).toHaveLength(2 - drawn);
      expect(match.state.memory).toBe(memory);
    },
  );

  it.each([
    { keepers: 0, field: ["stranger"] },
    { keepers: 1, field: ["harbor"] },
  ])("uses the stronger effect instead of the usual one with $keepers Tamers", async ({ keepers, field }) => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Delete 1 of your opponent's Digimon with 3000 DP or less. If you have a Tamer, delete 1 of their level 4 Digimon instead.",
      },
      own: (ids) => ({ battleArea: Array<string>(keepers).fill(ids.keeper) }),
      opponent: (ids) => ({ battleArea: [ids.harbor, ids.stranger] }),
    });
    expect(listField(match, 1)).toEqual(field);
  });

  it.each([
    { keepers: 1, field: ["stranger"] },
    { keepers: 2, field: [] },
  ])("raises the DP limit for each of $keepers Tamers", async ({ keepers, field }) => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Delete 1 of your opponent's Digimon with 3000 DP or less. For each of your Tamers, add 1000 to this effect's DP maximum.",
      },
      own: (ids) => ({ battleArea: Array<string>(keepers).fill(ids.keeper) }),
      opponent: (ids) => ({ battleArea: [ids.stranger] }),
    });
    expect(listField(match, 1)).toEqual(field);
  });

  it.each([
    { keepers: 0, field: ["stranger"] },
    { keepers: 1, field: [] },
  ])("raises the DP limit once with $keepers Tamers", async ({ keepers, field }) => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] Delete 1 of your opponent's Digimon with 3000 DP or less. If you have a Tamer, add 2000 to this effect's DP maximum.",
      },
      own: (ids) => ({ battleArea: Array<string>(keepers).fill(ids.keeper) }),
      opponent: (ids) => ({ battleArea: [ids.stranger] }),
    });
    expect(listField(match, 1)).toEqual(field);
  });

  it("deletes one card of each kind at the same time", async () => {
    const match = await playSource({
      text: { effectText: "[On Play] Delete 1 each of your opponent's level 3 Digimon and level 4 Digimon." },
      opponent: (ids) => ({ battleArea: [ids.harbor, ids.harbor, ids.stranger, ids.keeper] }),
    });
    expect(listField(match, 1)).toEqual(["harbor", "keeper"]);
  });

  it.each([
    { held: 1, isRefused: false, field: ["stranger"], hand: 0 },
    { held: 1, isRefused: true, field: [], hand: 1 },
    { held: 0, isRefused: false, field: [], hand: 0 },
  ])(
    "deletes unless the opponent trashes one of $held cards, refused $isRefused",
    async ({ held, isRefused, field, hand }) => {
      const match = await prepareMatch({
        text: {
          effectText:
            "[On Play] Your opponent may trash 1 card in their hand. If they don't, delete 1 of their Digimon.",
        },
        own: (ids) => ({ hand: [{ card: ids.source, as: "play" }] }),
        opponent: (ids) => ({ battleArea: [ids.stranger], hand: Array<string>(held).fill(ids.harbor) }),
      });
      if (isRefused) {
        refuseSelections({ match, seat: 1 });
      }
      await match.play("play");
      expect(listField(match, 1)).toEqual(field);
      expect(match.state.players[1]!.hand).toHaveLength(hand);
    },
  );

  it.each([
    { keepers: 0, memory: 5 },
    { keepers: 1, memory: 7 },
  ])("checks the condition behind a Delay with $keepers Tamers", async ({ keepers, memory }) => {
    const match = await prepareMatch({
      text: { optionEffectText: "[Main] <Delay> ・If you have a Tamer, gain 2 memory." },
      facts: option,
      own: (ids) => ({
        battleArea: [{ card: ids.source, as: "placed" }, ...Array<string>(keepers).fill(ids.keeper)],
      }),
    });
    await match.ready();
    const placed = match.perm("placed");
    const [effect] = observe(match.engine).activatableEffects(placed);
    expect(
      match.engine.applyIntent(0, {
        type: "activateEffect",
        sourceInstanceId: placed.topCard.instanceId,
        effectKey: effect!.effectKey,
      }),
    ).toEqual({ ok: true });
    await match.resolve();
    expect(match.state.memory).toBe(memory);
    expect(listCards(match, match.state.players[0]!.trash)).toEqual(["source"]);
  });
});

describe("granted effects and protection written by players, in a real match", () => {
  it("gives each of the player's Digimon the quoted effect until the opponent's turn ends", async () => {
    const match = await playSource({
      text: {
        effectText: '[On Play] Until your opponent\'s turn ends, all of your Digimon gain "[On Deletion] <Draw 1>."',
      },
      own: (ids) => ({ battleArea: [{ card: ids.stranger, as: "ally" }], deck: [ids.keeper, ids.keeper] }),
      opponent: (ids) => ({ battleArea: [{ card: ids.stranger, as: "rival" }], deck: [ids.keeper] }),
    });
    const { verb } = advance(match.engine);
    await verb.deletePermanent([match.perm("rival").permanentId], "byEffect");
    await match.resolve();
    expect(match.state.players.map(({ hand }) => hand.length)).toEqual([0, 0]);
    await verb.deletePermanent([match.perm("ally").permanentId], "byEffect");
    await match.resolve();
    expect(match.state.players.map(({ hand }) => hand.length)).toEqual([1, 0]);
  });

  it.each([
    { target: "ally", own: ["harbor"] },
    { target: "other", own: ["source", "harbor"] },
  ])("deletes itself only to save another Digimon it names: $target", async ({ target, own }) => {
    const match = await prepareMatch({
      text: {
        effectText:
          "[All Turns] When any of your other [Harbor] trait Digimon would be deleted, by deleting this Digimon, prevent that deletion.",
      },
      own: (ids) => ({
        battleArea: [ids.source, { card: ids.harbor, as: "ally" }, { card: ids.stranger, as: "other" }],
      }),
    });
    await match.ready();
    await advance(match.engine).verb.deletePermanent([match.perm(target).permanentId], "byEffect");
    await match.resolve();
    expect(listField(match, 0).filter((card) => card !== "stranger")).toEqual(own);
    expect(listField(match, 0).includes("stranger")).toBe(target === "ally");
  });

  it("draws when another Digimon with the same name is played, not for another name", async () => {
    const match = await prepareMatch({
      text: { effectText: "[All Turns] When another Digimon with the same name as this Digimon is played, <Draw 1>." },
      own: (ids) => ({
        battleArea: [ids.source],
        hand: [
          { card: ids.source, as: "namesake" },
          { card: ids.stranger, as: "stranger" },
        ],
        deck: [ids.keeper, ids.keeper, ids.keeper],
      }),
    });
    await match.ready();
    const drawAfter = async (alias: string) => {
      const before = match.state.players[0]!.deck.length;
      await advance(match.engine).verb.playInstances([match.inst(alias).instanceId]);
      await match.resolve();
      return before - match.state.players[0]!.deck.length;
    };
    expect(await drawAfter("stranger")).toBe(0);
    expect(await drawAfter("namesake")).toBe(1);
  });
});

describe("attacks written by players, in a real match", () => {
  it("redirects an attack from the player to the source", async () => {
    const match = await prepareMatch({
      text: {
        effectText:
          "[Opponent's Turn] When an opponent's Digimon attacks, you may change the attack target to this Digimon.",
      },
      facts: { dp: 9000 },
      own: (ids) => ({ battleArea: [ids.source], security: [ids.keeper, ids.keeper] }),
      opponent: (ids) => ({ battleArea: [{ card: ids.stranger, as: "attacker" }] }),
    });
    await declareAttack({ match, seat: 1, attacker: "attacker" });
    expect(match.state.players[0]!.security).toHaveLength(2);
    expect(listField(match, 0)).toEqual(["source"]);
    expect(listField(match, 1)).toEqual([]);
  });

  it("ends an attack for the cost of suspending the source", async () => {
    const match = await prepareMatch({
      text: {
        effectText: "[Opponent's Turn] When an opponent's Digimon attacks, by suspending this Tamer, end that attack.",
      },
      facts: tamer,
      own: (ids) => ({ battleArea: [{ card: ids.source, as: "source" }], security: [ids.keeper, ids.keeper] }),
      opponent: (ids) => ({
        battleArea: [
          { card: ids.stranger, as: "first" },
          { card: ids.stranger, as: "second" },
        ],
      }),
    });
    await declareAttack({ match, seat: 1, attacker: "first" });
    expect(match.perm("source").isSuspended).toBe(true);
    expect(match.perm("first").isSuspended).toBe(true);
    expect(match.state.players[0]!.security).toHaveLength(2);
    await declareAttack({ match, seat: 1, attacker: "second" });
    expect(match.state.players[0]!.security).toHaveLength(1);
  });

  it("lets only the source attack an unsuspended Digimon", async () => {
    const match = await prepareMatch({
      text: { effectText: "[Your Turn] This Digimon can attack your opponent's unsuspended Digimon." },
      facts: { dp: 9000 },
      own: (ids) => ({
        battleArea: [
          { card: ids.source, as: "source" },
          { card: ids.stranger, as: "ally" },
        ],
      }),
      opponent: (ids) => ({ battleArea: [{ card: ids.harbor, as: "target" }] }),
    });
    await match.ready();
    const target = { kind: "permanent", permanentId: match.perm("target").permanentId } as const;
    const attackerPermanentId = match.perm("ally").permanentId;
    expect(match.engine.applyIntent(0, { type: "attack", attackerPermanentId, target })).toMatchObject({ ok: false });
    await declareAttack({ match, seat: 0, attacker: "source", target: "target" });
    expect(listField(match, 1)).toEqual([]);
  });

  it.each([
    { target: undefined, drawn: 1 },
    { target: "target", drawn: 0 },
  ])("draws only for an attack on a player: $target", async ({ target, drawn }) => {
    const match = await prepareMatch({
      text: { effectText: "[Your Turn] When this Digimon attacks a player, <Draw 1>." },
      facts: { dp: 9000 },
      own: (ids) => ({ battleArea: [{ card: ids.source, as: "source" }], deck: [ids.keeper, ids.keeper] }),
      opponent: (ids) => ({
        battleArea: [{ card: ids.harbor, as: "target", suspended: true }],
        security: [ids.keeper, ids.keeper],
      }),
    });
    await declareAttack({ match, seat: 0, attacker: "source", target });
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });

  it.each([
    { attacker: "harbor", bonus: 2000 },
    { attacker: "stranger", bonus: 0 },
  ] as const)("gives an attacking $attacker $bonus DP for the trait it names", async ({ attacker, bonus }) => {
    const match = await prepareMatch({
      text: {
        effectText:
          "[Your Turn] When one of your Digimon attacks, if it has the [Harbor] trait, it gets +2000 DP for the turn.",
      },
      facts: { dp: 1000 },
      own: (ids) => ({
        battleArea: [
          { card: ids.source, as: "source" },
          { card: ids[attacker], as: "attacker" },
        ],
      }),
      opponent: (ids) => ({ security: [ids.keeper, ids.keeper] }),
    });
    await declareAttack({ match, seat: 0, attacker: "attacker" });
    expect(match.perm("attacker").currentDP).toBe(cards[attacker].dp + bonus);
    expect(match.perm("source").currentDP).toBe(1000);
  });

  it("makes only the chosen Digimon attack at the start of the opponent's main phase", async () => {
    const match = await playSource({
      text: {
        effectText:
          '[On Play] Give 1 of your opponent\'s Digimon "[Start of Your Main Phase] Attack with this Digimon." until the end of their turn.',
      },
      own: (ids) => ({ security: [ids.keeper, ids.keeper], deck: [ids.keeper, ids.keeper] }),
      opponent: (ids) => ({
        battleArea: [ids.stranger, ids.stranger],
        security: [ids.keeper],
        deck: [ids.keeper, ids.keeper],
      }),
    });
    match.state.turnSeat = 1;
    await advance(match.engine).runTurn(1);
    await match.resolve();
    expect(match.state.players[1]!.battleArea.map(({ isSuspended }) => isSuspended).sort()).toEqual([false, true]);
    expect(match.state.players[0]!.security).toHaveLength(1);
  });

  it.each([
    { dp: 9000, own: ["source"], opponent: [] },
    { dp: 2000, own: [], opponent: ["stranger"] },
  ])("settles a battle between the source with $dp DP and a rival", async ({ dp, own, opponent }) => {
    const match = await playSource({
      text: { effectText: "[On Play] This Digimon may battle 1 of your opponent's Digimon." },
      facts: { dp },
      opponent: (ids) => ({ battleArea: [ids.stranger], security: [ids.keeper] }),
    });
    expect(listField(match, 0)).toEqual(own);
    expect(listField(match, 1)).toEqual(opponent);
    expect(match.state.players[1]!.security).toHaveLength(1);
  });
});

describe("links and Tokens written by players, in a real match", () => {
  it("links a card from the trash to a Digimon that meets its requirement", async () => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] You may link 1 [Harbor] trait Digimon card from your trash to 1 of your Digimon without paying the cost.",
      },
      own: (ids) => ({ battleArea: [{ card: ids.stranger, as: "host" }], trash: [ids.harbor, ids.plug] }),
    });
    expect(listCards(match, match.perm("host").linked)).toEqual(["plug"]);
    expect(match.perm("host").currentDP).toBe(7000);
    expect(listCards(match, match.state.players[0]!.trash)).toEqual(["harbor"]);
    expect(match.state.memory).toBe(2);
  });

  it("plays a cheaper Tamer only the first time the source gets linked in a turn", async () => {
    const match = await prepareMatch({
      text: {
        effectText:
          "[Your Turn] [Once Per Turn] When this Digimon gets linked, you may play 1 [Appmon] trait Tamer card from your hand with the cost reduced by 2.",
      },
      facts: { types: ["Stranger"] },
      own: (ids) => ({
        battleArea: [{ card: ids.source, as: "source" }],
        hand: [{ card: ids.plug, as: "first" }, { card: ids.plug, as: "second" }, ids.captain, ids.captain, ids.keeper],
      }),
    });
    await match.ready();
    const memory = [];
    for (const alias of ["first", "second"]) {
      const { instanceId } = match.inst(alias);
      const { permanentId } = match.perm("source");
      expect(match.engine.applyIntent(0, { type: "linkCard", instanceId, targetPermanentId: permanentId })).toEqual({
        ok: true,
      });
      await match.resolve();
      memory.push(match.state.memory);
    }
    expect(memory).toEqual([2, 1]);
    expect(listField(match, 0)).toEqual(["source", "captain"]);
    expect(listCards(match, match.state.players[0]!.hand).sort()).toEqual(["captain", "keeper"]);
  });

  it("plays an official Token next to the source", async () => {
    const match = await playSource({
      text: { effectText: "[On Play] You may play 1 [Familiar] Token without paying the cost." },
    });
    const { battleArea } = match.state.players[0]!;
    expect(battleArea.map(({ topCard }) => getCardDefinition(topCard.cardId)?.nameEn)).toEqual([
      "Custom 1",
      "Familiar Token",
    ]);
    expect(match.state.memory).toBe(2);
  });
});

describe("choices and short changes written by players, in a real match", () => {
  it.each([
    { held: 3, memory: 4, hand: 3 },
    { held: 1, memory: 2, hand: 2 },
  ])("takes only one side of an otherwise with $held cards in the hand", async ({ held, memory, hand }) => {
    const match = await playSource({
      text: {
        effectText: "[On Play] If you have 3 or more cards in your hand, gain 2 memory. Otherwise, <Draw 1>.",
      },
      own: (ids) => ({ hand: Array.from({ length: held }, () => ids.keeper), deck: [ids.keeper, ids.keeper] }),
    });
    expect(match.state.memory).toBe(memory);
    expect(match.state.players[0]!.hand).toHaveLength(hand);
  });

  it.each([
    { held: 3, memory: 3, hand: 4 },
    { held: 1, memory: 2, hand: 1 },
  ])("keeps both parts of one sentence under its condition with $held cards in the hand", async (turn) => {
    const match = await playSource({
      text: { effectText: "[On Play] If you have 3 or more cards in your hand, gain 1 memory, then <Draw 1>." },
      own: (ids) => ({ hand: Array.from({ length: turn.held }, () => ids.keeper), deck: [ids.keeper, ids.keeper] }),
    });
    expect(match.state.memory).toBe(turn.memory);
    expect(match.state.players[0]!.hand).toHaveLength(turn.hand);
  });

  it("spares only the chosen Digimon", async () => {
    const match = await playSource({
      text: { effectText: "[On Play] Choose 1 of your opponent's Digimon and delete all of their other Digimon." },
      own: (ids) => ({ battleArea: [ids.harbor] }),
      opponent: (ids) => ({ battleArea: [ids.stranger, ids.stranger, ids.harbor] }),
    });
    expect(match.state.players[1]!.battleArea).toHaveLength(1);
    expect(listField(match, 0).sort()).toEqual(["harbor", "source"]);
  });

  it("lets the opponent choose which of their Digimon is deleted", async () => {
    const match = await prepareMatch({
      text: { effectText: "[On Play] Your opponent deletes 1 of their Digimon." },
      own: (ids) => ({ hand: [{ card: ids.source, as: "play" }] }),
      opponent: (ids) => ({ battleArea: [ids.stranger, ids.harbor] }),
    });
    const applyIntent = vi.spyOn(match.engine, "applyIntent");
    await match.play("play");
    const choosingSeats = applyIntent.mock.calls.flatMap(([seat, intent]) =>
      intent.type === "respondDecision" ? [seat] : [],
    );
    expect(match.state.players[1]!.battleArea).toHaveLength(1);
    expect(listField(match, 0)).toEqual(["source"]);
    expect(choosingSeats).toContain(1);
  });

  it("trashes one digivolution card from every opposing Digimon that has one", async () => {
    const match = await playSource({
      text: { effectText: "[On Play] Trash 1 digivolution card from each of your opponent's Digimon." },
      opponent: (ids) => ({
        battleArea: [
          { card: ids.stranger, as: "tall", under: [ids.harbor, ids.keeper] },
          { card: ids.stranger, as: "short", under: [ids.harbor] },
          { card: ids.stranger, as: "bare" },
        ],
      }),
    });
    expect(["tall", "short", "bare"].map((name) => match.perm(name).stack.length)).toEqual([1, 0, 0]);
    expect(match.state.players[1]!.trash).toHaveLength(2);
  });

  it("drops the attack bonus when the attack ends", async () => {
    const match = await prepareMatch({
      text: { effectText: "[When Attacking] This Digimon gets +3000 DP until the end of the attack." },
      facts: { dp: 3000 },
      own: (ids) => ({ battleArea: [{ card: ids.source, as: "attacker" }] }),
      opponent: (ids) => ({ battleArea: [{ card: ids.stranger, as: "rival", suspended: true }] }),
    });
    await declareAttack({ match, seat: 0, attacker: "attacker", target: "rival" });
    expect(listField(match, 0)).toEqual(["source"]);
    expect(listField(match, 1)).toEqual([]);
    expect(match.perm("attacker").currentDP).toBe(3000);
  });

  it("gives both changes to the opposing Digimon, not to the source", async () => {
    const match = await playSource({
      text: {
        effectText:
          "[On Play] 1 of your opponent's Digimon gets -1000 DP until their turn ends. It further gets -1000 DP for each of your Tamers.",
      },
      facts: { dp: 4000 },
      own: (ids) => ({ battleArea: [ids.keeper, ids.keeper] }),
      opponent: (ids) => ({ battleArea: [{ card: ids.stranger, as: "rival" }] }),
    });
    expect(match.perm("rival").currentDP).toBe(2000);
    expect(match.state.players[0]!.battleArea.map(({ currentDP }) => currentDP)).toContain(4000);
  });

  it.each([
    { allies: 1, left: 0 },
    { allies: 2, left: 1 },
  ])("saves a Digimon only by deleting another one, with $allies on the field", async ({ allies, left }) => {
    const match = await prepareMatch({
      text: {
        effectText:
          "[All Turns] When one of your [Harbor] trait Digimon would be deleted, by deleting 1 of your other [Harbor] trait Digimon, prevent that deletion.",
      },
      facts: { ...tamer },
      own: (ids) => ({
        battleArea: [
          ids.source,
          { card: ids.harbor, as: "attacker" },
          ...Array.from({ length: allies - 1 }, () => ids.harbor),
        ],
      }),
      opponent: (ids) => ({ battleArea: [{ card: ids.stranger, as: "rival", suspended: true }] }),
    });
    await declareAttack({ match, seat: 0, attacker: "attacker", target: "rival" });
    expect(listField(match, 0).filter((card) => card === "harbor")).toHaveLength(left);
  });
});
