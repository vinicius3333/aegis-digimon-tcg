import { CardColor, CardKind, type Seat } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { advance } from "#api/engine/testkit/advance";
import { attackPlayer } from "#api/engine/testkit/attackPlayer";
import { settle } from "#api/engine/testkit/harness";
import { observe } from "#api/engine/testkit/observe";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(effectText: string) {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  expect(isComplete).toBe(true);
  return { effectText, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

const red = { colors: [CardColor.Red], playCost: 0 };
const tamer = { ...red, kind: CardKind.Tamer, dp: undefined, level: undefined };
const harbor = { ...red, types: ["Harbor"], level: 3, dp: 3000 };
const stranger = { ...red, types: ["Stranger"], level: 4, dp: 5000 };
const blocker = { trigger: "Static", keywords: [{ keyword: "Blocker" }], actions: [] };

type Match = ReturnType<typeof setupCustomScriptMatch>;

async function startTurn(match: Match, seat: Seat): Promise<void> {
  await match.ready();
  match.state.turnSeat = seat;
  await advance(match.engine).recompute();
}

describe("conditions about a Digimon that was deleted, in a real match", () => {
  it.each([
    { wording: "had digivolution cards", under: 1, drawn: 1 },
    { wording: "had digivolution cards", under: 0, drawn: 0 },
    { wording: "had no digivolution cards", under: 1, drawn: 0 },
    { wording: "had no digivolution cards", under: 0, drawn: 1 },
  ])("draws $drawn with $under cards under it when it '$wording'", async ({ wording, under, drawn }) => {
    const source = await readCard(`[On Deletion] If this Digimon ${wording}, <Draw 1>.`);
    const match = setupCustomScriptMatch({
      cards: { source: { ...stranger, ...source }, stranger },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "source", under: Array<string>(under).fill(ids.stranger) }],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.ready();
    await advance(match.engine).verb.deletePermanent([match.perm("source").permanentId], "byEffect");
    await match.resolve();
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });

  it.each([
    { seat: 0, drawn: 1 },
    { seat: 1, drawn: 0 },
  ] as const)("draws $drawn on the turn of seat $seat with [Your Turn]", async ({ seat, drawn }) => {
    const source = await readCard("[Your Turn] When this Digimon is deleted, <Draw 1>.");
    const match = setupCustomScriptMatch({
      cards: { source: { ...stranger, ...source }, stranger },
      board: (ids) => ({ 0: { battleArea: [{ card: ids.source, as: "source" }], deck: [ids.stranger] }, 1: {} }),
    });
    await startTurn(match, seat);
    await advance(match.engine).verb.deletePermanent([match.perm("source").permanentId], "byEffect");
    await match.resolve();
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });
});

describe("one choice over a whole sentence, in a real match", () => {
  it.each([
    { wording: "trash 1 card in your hand and gain 1 memory", declined: false, memory: 6, hand: 0 },
    { wording: "trash 1 card in your hand and gain 1 memory", declined: true, memory: 5, hand: 1 },
    { wording: "trash 1 card in your hand, gain 1 memory and <Draw 1>", declined: false, memory: 6, hand: 1 },
    { wording: "trash 1 card in your hand, gain 1 memory and <Draw 1>", declined: true, memory: 5, hand: 1 },
  ])(
    "leaves $memory memory for 'you may $wording', declined $declined",
    async ({ wording, declined, memory, hand }) => {
      const source = await readCard(`[On Deletion] You may ${wording}.`);
      const match = setupCustomScriptMatch({
        cards: { source: { ...stranger, ...source }, stranger },
        board: (ids) => ({
          0: { battleArea: [{ card: ids.source, as: "source" }], hand: [ids.stranger], deck: [ids.stranger] },
          1: {},
        }),
        autoDeclineOptional: declined,
      });
      await match.ready();
      await advance(match.engine).verb.deletePermanent([match.perm("source").permanentId], "byEffect");
      await match.resolve();
      expect(match.state.memory).toBe(memory);
      expect(match.state.players[0]!.hand).toHaveLength(hand);
    },
  );
});

describe("events that no official card scripts the same way, in a real match", () => {
  it.each([
    { wording: "your opponent's security is checked", drawn: 1 },
    { wording: "your security is checked", drawn: 0 },
  ])("draws $drawn for '$wording' when the opponent's is checked", async ({ wording, drawn }) => {
    const source = await readCard(`[All Turns] When ${wording}, <Draw 1>.`);
    const match = setupCustomScriptMatch({
      cards: { source: { ...tamer, ...source }, stranger },
      board: (ids) => ({
        0: { battleArea: [ids.source, { card: ids.stranger, as: "attacker" }], deck: [ids.stranger, ids.stranger] },
        1: { security: [ids.stranger, ids.stranger] },
      }),
    });
    await match.ready();
    await attackPlayer({ setup: match, seat: 0, attacker: match.perm("attacker") });
    expect(match.state.players.map(({ security, hand }) => [security.length, hand.length])).toEqual([
      [0, drawn],
      [1, 0],
    ]);
  });

  it.each([
    { blocking: "source", drawn: 1 },
    { blocking: "other", drawn: 0 },
  ] as const)("draws $drawn when $blocking blocks", async ({ blocking, drawn }) => {
    const source = await readCard("[All Turns] When this Digimon blocks, <Draw 1>.");
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...stranger, ...source, effects: [...(source.effects ?? []), blocker] },
        other: { ...stranger, effects: [blocker] },
        stranger,
      },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.stranger, as: "attacker" }] },
        1: {
          battleArea: [
            { card: ids.source, as: "source" },
            { card: ids.other, as: "other" },
          ],
          deck: [ids.stranger, ids.stranger],
          security: [ids.stranger],
        },
      }),
    });
    await match.ready();
    const attackerPermanentId = match.perm("attacker").permanentId;
    expect(match.engine.applyIntent(0, { type: "attack", attackerPermanentId, target: { kind: "player" } })).toEqual({
      ok: true,
    });
    await settle(() => match.events.some(({ kind }) => kind === "blockWindowOpened"));
    const blockerPermanentId = match.perm(blocking).permanentId;
    expect(match.engine.applyIntent(1, { type: "declareBlock", blockerPermanentId })).toEqual({ ok: true });
    await advance(match.engine).finishAttack();
    await match.resolve();
    expect(match.state.players[1]!.hand).toHaveLength(drawn);
  });

  it.each([
    { deleter: "source", victim: "foe", drawn: 1 },
    { deleter: "source", victim: "ally", drawn: 1 },
    { deleter: "ally", victim: "foe", drawn: 0 },
  ] as const)("draws $drawn when $deleter deletes $victim by an effect", async ({ deleter, victim, drawn }) => {
    const reacts = await readCard("[Your Turn] When this Digimon deletes another Digimon, <Draw 1>.");
    const controller = victim === "foe" ? "opponent" : "mine";
    const deletes = {
      kind: "Delete",
      target: { filter: { controller, kind: ["Digimon"], excludeSelf: true, levels: [3] }, count: 1 },
    };
    const attacks = { trigger: "WhenAttacking", actions: [deletes] };
    const match = setupCustomScriptMatch({
      cards: {
        source: { ...stranger, ...reacts, effects: [...(reacts.effects ?? []), attacks] },
        striker: { ...stranger, effects: [attacks] },
        harbor,
        stranger,
      },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "source" }, { card: ids.striker, as: "ally" }, ids.harbor],
          deck: [ids.stranger, ids.stranger],
        },
        1: { battleArea: [ids.harbor], security: [ids.stranger, ids.stranger] },
      }),
    });
    await match.ready();
    await attackPlayer({ setup: match, seat: 0, attacker: match.perm(deleter) });
    expect(match.state.players[victim === "foe" ? 1 : 0]!.trash.map(({ cardId }) => cardId)).toContain(
      match.cardIds.harbor,
    );
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });
});

describe("conditions about a chosen or played Digimon, in a real match", () => {
  it.each([
    { fact: "it has <Blocker>", target: "guard", drawn: 1 },
    { fact: "it has <Blocker>", target: "stranger", drawn: 0 },
    { fact: "that Digimon is level 3 or lower", target: "harbor", drawn: 1 },
    { fact: "that Digimon is level 3 or lower", target: "stranger", drawn: 0 },
  ] as const)("draws $drawn after suspending $target when '$fact'", async ({ fact, target, drawn }) => {
    const source = await readCard(`[On Play] Suspend 1 of your opponent's Digimon. If ${fact}, <Draw 1>.`);
    const match = setupCustomScriptMatch({
      cards: { source: { ...red, ...source }, guard: { ...stranger, effects: [blocker] }, harbor, stranger },
      board: (ids) => ({
        0: {
          battleArea: [ids.guard, ids.harbor],
          hand: [{ card: ids.source, as: "play" }],
          deck: [ids.stranger, ids.stranger],
        },
        1: { battleArea: [{ card: ids[target], as: "target" }] },
      }),
    });
    await match.play("play");
    expect(match.perm("target").isSuspended).toBe(true);
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });

  it.each([
    { under: 0, left: 1 },
    { under: 1, left: 2 },
  ])("deletes only the suspended Digimon, and only without cards under it ($under)", async ({ under, left }) => {
    const source = await readCard(
      "[On Play] Suspend 1 of your opponent's Digimon. If it has no digivolution cards, delete it.",
    );
    const match = setupCustomScriptMatch({
      cards: { source: { ...red, ...source }, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: {
          battleArea: Array.from({ length: 2 }, () => ({
            card: ids.stranger,
            under: Array<string>(under).fill(ids.stranger),
          })),
        },
      }),
    });
    await match.play("play");
    const { battleArea } = match.state.players[1]!;
    expect(battleArea).toHaveLength(left);
    expect(battleArea.filter(({ isSuspended }) => isSuspended)).toHaveLength(left - 1);
  });

  it.each([
    { fact: "it has 3000 DP or less", played: "harbor", drawn: 1 },
    { fact: "it has 3000 DP or less", played: "stranger", drawn: 0 },
    { fact: "it has <Blocker>", played: "guard", drawn: 1 },
    { fact: "it has <Blocker>", played: "stranger", drawn: 0 },
  ] as const)("draws $drawn when $played is played and '$fact'", async ({ fact, played, drawn }) => {
    const source = await readCard(`[Your Turn] When one of your Digimon is played, if ${fact}, <Draw 1>.`);
    const match = setupCustomScriptMatch({
      cards: { source: { ...tamer, ...source }, guard: { ...stranger, effects: [blocker] }, harbor, stranger },
      board: (ids) => ({
        0: {
          battleArea: [ids.source, ids.guard, ids.harbor],
          hand: [{ card: ids[played], as: "play" }],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });
});

it.each([
  { played: "harbor", autoDeclineOptional: false, drawn: 1, gained: 1 },
  { played: "harbor", autoDeclineOptional: true, drawn: 0, gained: 0 },
  { played: "stranger", autoDeclineOptional: false, drawn: 0, gained: 0 },
] as const)(
  "gives the later sentence only to who met the condition and paid: $played, declined $autoDeclineOptional",
  async ({ played, autoDeclineOptional, drawn, gained }) => {
    const source = await readCard(
      "[Your Turn] When your Digimon are played or digivolve, if any of them have the [Harbor] trait, by suspending this Tamer, <Draw 1>. Then, gain 1 memory.",
    );
    const match = setupCustomScriptMatch({
      autoDeclineOptional,
      cards: { source: { ...tamer, ...source }, harbor, stranger },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.source, as: "keeper" }],
          hand: [{ card: ids[played], as: "play" }],
          deck: [ids.stranger, ids.stranger],
        },
        1: {},
      }),
    });
    await match.play("play");
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
    expect(match.state.memory).toBe(5 + gained);
    expect(match.perm("keeper").isSuspended).toBe(drawn > 0);
  },
);

it("keeps this Digimon until the end of the turn in which it was played", async () => {
  const source = await readCard("[On Play] Gain 1 memory. At the end of the turn, delete this Digimon.");
  const match = setupCustomScriptMatch({
    cards: { source: { ...stranger, ...source }, stranger },
    board: (ids) => ({
      0: { hand: [{ card: ids.source, as: "play" }], deck: Array<string>(4).fill(ids.stranger) },
      1: { deck: Array<string>(4).fill(ids.stranger) },
    }),
  });
  await match.play("play");
  expect(match.state.players[0]!.battleArea).toHaveLength(1);
  await advance(match.engine).runTurn(0);
  expect(match.state.players[0]).toMatchObject({ battleArea: { length: 0 }, trash: { length: 1 } });
});

it.each([
  { attacking: true, isProtected: true },
  { attacking: false, isProtected: false },
])("protects this Digimon only during an attack ($attacking)", async ({ attacking, isProtected }) => {
  const source = await readCard("[All Turns] During attacks, this Digimon isn't affected by your opponent's effects.");
  const match = setupCustomScriptMatch({
    cards: { source: { ...stranger, ...source }, guard: { ...stranger, effects: [blocker] }, stranger },
    board: (ids) => ({
      0: { battleArea: [{ card: ids.source, as: "source" }] },
      1: { battleArea: [ids.guard], security: [ids.stranger] },
    }),
  });
  await match.ready();
  if (attacking) {
    const attackerPermanentId = match.perm("source").permanentId;
    match.engine.applyIntent(0, { type: "attack", attackerPermanentId, target: { kind: "player" } });
    await settle(() => match.events.some(({ kind }) => kind === "blockWindowOpened"));
    await advance(match.engine).recompute();
  }
  expect(observe(match.engine).isRestricted(match.perm("source"), "beAffected")).toBe(isProtected);
});
