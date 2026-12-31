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

const tamer = { kind: CardKind.Tamer, dp: undefined, level: undefined };
const stranger = { types: ["Stranger"], level: 4, dp: 5000 };

describe("lasting effects written the way players write them, in a real match", () => {
  it("gives a quoted effect to the opponent's Digimon, also to one that enters later", async () => {
    const source = await readCard({
      effectText:
        '[On Play] Until your opponent\'s turn ends, all of their Digimon gain "[On Deletion] Trash the top card of your security stack."',
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }], security: Array<string>(3).fill(ids.stranger) },
        1: {
          battleArea: [ids.stranger],
          hand: [{ card: ids.stranger, as: "later" }],
          security: Array<string>(3).fill(ids.stranger),
        },
      }),
    });
    await match.play("play");
    await advance(match.engine).verb.playInstances([match.inst("later").instanceId]);
    await match.resolve();
    const [own, opponent] = match.state.players;
    const permanentIds = opponent!.battleArea.map(({ permanentId }) => permanentId);
    expect(permanentIds).toHaveLength(2);
    await advance(match.engine).verb.deletePermanent(permanentIds, "byEffect");
    await match.resolve();
    expect([own!.security.length, opponent!.security.length]).toEqual([3, 1]);
  });

  it.each([1, 0])("ignores only the opponent's Options while $0 Tamer is in play", async (keepers) => {
    const source = await readCard({
      effectText: "[All Turns] While you have a Tamer, this Digimon isn't affected by your opponent's Option effects.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper: tamer },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "source" }, ...Array<string>(keepers).fill(ids.keeper)] },
        1: {},
      }),
    });
    await match.ready();
    const isImmuneTo = (kind: string) =>
      observe(match.engine).isRestrictedByEffect(match.perm("source"), "beAffected", kind);
    expect([isImmuneTo("Option"), isImmuneTo("Digimon")]).toEqual([keepers > 0, false]);
  });

  it.each([
    { keepers: 1, exit: "hand", isKept: true },
    { keepers: 1, exit: "trash", isKept: false },
    { keepers: 0, exit: "hand", isKept: false },
  ])("stays against the $exit with $keepers Tamers: $isKept", async ({ keepers, exit, isKept }) => {
    const source = await readCard({
      effectText:
        "[All Turns] While you have a Tamer, this Digimon can't leave the battle area other than by deletion.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper: tamer },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "source" }, ...Array<string>(keepers).fill(ids.keeper)] },
        1: {},
      }),
    });
    await match.ready();
    const { permanentId, topCard } = match.perm("source");
    const { verb } = advance(match.engine);
    await (exit === "hand" ? verb.returnToHand([topCard.instanceId]) : verb.deletePermanent([permanentId], "byEffect"));
    await match.resolve();
    expect(match.state.players[0]!.battleArea.some((permanent) => permanent.permanentId === permanentId)).toBe(isKept);
  });

  it("saves another Digimon by deleting the one that has the effect", async () => {
    const source = await readCard({
      effectText:
        "[All Turns] When any of your Digimon would be deleted, by deleting this Digimon, prevent its deletion.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger },
      board: (ids) => ({
        0: { battleArea: [ids.source, { card: ids.stranger, as: "saved" }, ids.stranger] },
        1: {},
      }),
    });
    await match.ready();
    const { permanentId } = match.perm("saved");
    await advance(match.engine).verb.deletePermanent([permanentId], "byEffect");
    await match.resolve();
    const { battleArea, trash } = match.state.players[0]!;
    expect(battleArea.map((permanent) => permanent.permanentId)).toContain(permanentId);
    expect(trash.map(({ cardId }) => cardId)).toEqual([match.cardIds.source]);
  });

  it.each([true, false])("gains Rush and attacks as one choice, declined %s", async (autoDeclineOptional) => {
    const source = await readCard({
      effectText: "[On Play] 1 of your Digimon may gain <Rush> for the turn and attack.",
    });
    const match = setupCustomScriptMatch({
      autoDeclineOptional,
      cards: { source, stranger },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }] },
        1: { security: [ids.stranger, ids.stranger] },
      }),
    });
    await match.play("play");
    await advance(match.engine).finishAttack();
    await match.resolve();
    expect(match.state.players[1]!.security).toHaveLength(autoDeclineOptional ? 2 : 1);
  });

  it.each([1, 0])(
    "strengthens its Security Digimon only after trashing the card paid, with %s in hand",
    async (hand) => {
      const source = await readCard({
        effectText:
          "[On Play] By trashing 1 card in your hand, all of your Security Digimon get +3000 DP for the turn.",
      });
      const match = setupCustomScriptMatch({
        cards: { source, stranger },
        board: (ids) => ({
          0: { hand: [{ card: ids.source, as: "play" }, ...Array<string>(hand).fill(ids.stranger)] },
          1: {},
        }),
      });
      await match.play("play");
      expect(observe(match.engine).securityDp(0)).toBe(hand > 0 ? 3000 : 0);
    },
  );

  it.each([1, 0])("weakens the same Digimon further after the cost, with %s in hand", async (hand) => {
    const source = await readCard({
      effectText:
        "[On Play] 1 of your opponent's Digimon gets -3000 DP until their turn ends. By trashing 1 card in your hand, it further gets -2000 DP.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger: { ...stranger, dp: 9000 } },
      board: (ids) => ({
        0: { hand: [{ card: ids.source, as: "play" }, ...Array<string>(hand).fill(ids.stranger)] },
        1: { battleArea: [ids.stranger, ids.stranger] },
      }),
    });
    await match.play("play");
    const powers = match.state.players[1]!.battleArea.map(({ currentDP }) => currentDP);
    expect(powers.sort()).toEqual([hand > 0 ? 4000 : 6000, 9000]);
  });

  it("turns only the chosen Tamer into a Digimon that blocks and can't digivolve", async () => {
    const source = await readCard({
      effectText:
        "[On Play] Until your opponent's turn ends, 1 of your Tamers is also treated as a 3000 DP Digimon, can't digivolve, and gains <Blocker>.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, keeper: tamer },
      board: (ids) => ({
        0: { battleArea: [ids.keeper, ids.keeper], hand: [{ card: ids.source, as: "play" }] },
        1: {},
      }),
    });
    await match.play("play");
    const seen = observe(match.engine);
    const keepers = match.state.players[0]!.battleArea.filter(({ topCard }) => topCard.cardId === match.cardIds.keeper);
    const turned = keepers.filter((permanent) => seen.hasKeyword(permanent, "Blocker"));
    expect(turned.map(({ currentDP }) => currentDP)).toEqual([3000]);
    expect(keepers.map((permanent) => seen.isRestricted(permanent, "digivolve")).sort()).toEqual([false, true]);
  });

  it.each([
    { color: CardColor.Red, trashed: "source" },
    { color: CardColor.Green, trashed: "ally" },
  ] as const)("takes the place of a $color Digimon only when Decoy names the color", async ({ color, trashed }) => {
    const source = await readCard({ effectText: "[All Turns] This Digimon gains <Decoy (Red/Black)>." });
    const match = setupCustomScriptMatch({
      cards: { source, ally: { ...stranger, colors: [color] } },
      board: (ids) => ({ 0: { battleArea: [ids.source, { card: ids.ally, as: "ally" }] }, 1: {} }),
    });
    await match.ready();
    const { verb } = advance(match.engine);
    verb.enterEffectResolution(1, ["Digimon"]);
    await verb.deletePermanent([match.perm("ally").permanentId], "byEffect");
    verb.leaveEffectResolution();
    await match.resolve();
    expect(match.state.players[0]!.trash.map(({ cardId }) => cardId)).toEqual([match.cardIds[trashed]]);
  });

  it.each([1, 0])("locks the stacked cards only after paying, with %s in hand", async (hand) => {
    const source = await readCard({
      effectText:
        "[On Play] By trashing 1 card in your hand, your opponent's effects can't trash any of your Digimon's stacked cards until their turn ends.",
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger },
      board: (ids) => ({
        0: {
          battleArea: [{ card: ids.stranger, as: "host", under: [{ card: ids.stranger, as: "under" }] }],
          hand: [{ card: ids.source, as: "play" }, ...Array<string>(hand).fill(ids.stranger)],
        },
        1: {},
      }),
    });
    await match.play("play");
    const host = match.perm("host");
    await advance(match.engine).verb.trashDigivolutionCards(host.permanentId, [match.inst("under").instanceId], 1);
    expect(host.stack).toHaveLength(hand);
  });

  it.each([
    { under: 0, isDeleted: true },
    { under: 1, isDeleted: false },
  ])("deletes the attacked Digimon with $under digivolution cards: $isDeleted", async ({ under, isDeleted }) => {
    const source = await readCard({
      effectText:
        '[On Play] All of your Digimon gain "[Your Turn] When attacking an opponent\'s Digimon with no digivolution cards, delete that Digimon" for the turn.',
    });
    const match = setupCustomScriptMatch({
      cards: { source, stranger: { ...stranger, dp: 1000 }, wall: { ...stranger, dp: 9000 } },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.stranger, as: "attacker" }], hand: [{ card: ids.source, as: "play" }] },
        1: {
          battleArea: [{ card: ids.wall, as: "wall", suspended: true, under: Array<string>(under).fill(ids.wall) }],
        },
      }),
    });
    await match.play("play");
    expect(
      match.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: match.perm("attacker").permanentId,
        target: { kind: "permanent", permanentId: match.perm("wall").permanentId },
      }),
    ).toEqual({ ok: true });
    await advance(match.engine).finishAttack();
    await match.resolve();
    expect(match.state.players[1]!.battleArea).toHaveLength(isDeleted ? 0 : 1);
  });

  it.each([1, 0])("keeps the opponent's Tamers suspended only with %s Digimon of its own", async (allies) => {
    const source = await readCard({
      effectText:
        "[Opponent's Turn] While you have a Digimon, your opponent's Tamers don't unsuspend during their unsuspend phase.",
    });
    const match = setupCustomScriptMatch({
      cards: { source: { ...tamer, ...source }, keeper: tamer, stranger },
      board: (ids) => ({
        0: { battleArea: [ids.source, ...Array<string>(allies).fill(ids.stranger)] },
        1: { battleArea: [{ card: ids.keeper, as: "keeper", suspended: true }], deck: [ids.stranger, ids.stranger] },
      }),
    });
    await match.ready();
    match.state.turnSeat = 1;
    await advance(match.engine).runTurn(1);
    expect(match.perm("keeper").isSuspended).toBe(allies > 0);
  });
});
