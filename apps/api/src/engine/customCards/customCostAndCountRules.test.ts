import { observe } from "#api/engine/testkit/observe";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { describe, expect, it } from "vitest";
import "#api/cards/index";

const selfTarget = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const draws = (amount: number) => ({ kind: "Draw", amount, controller: "mine" });
const cards = { other: { name: "Quiet Pebble" } };

type SetupParams = { action: object; hand?: number; deck?: number; preferOptionIndex?: number };

function setupOnPlay({ action, hand = 0, deck = 8, preferOptionIndex }: SetupParams) {
  return setupCustomScriptMatch({
    cards: { source: { name: "Loud Pebble", effects: [{ trigger: "OnPlay", actions: [action] }] }, ...cards },
    board: ({ source, other }) => ({
      0: {
        hand: [{ card: source, as: "source" }, ...Array<string>(hand).fill(other)],
        deck: Array<string>(deck).fill(other),
      },
    }),
    preferOptionIndex,
  });
}

describe("a card that is played by its own effect", () => {
  const zones = [
    { zone: "hand", residence: { isFromHand: true }, kind: "trash" },
    { zone: "trash", residence: { isFromTrash: true }, kind: "return" },
  ] as const;
  const setupSelfPlay = ({ zone, residence, kind }: (typeof zones)[number], others: number) => {
    const cost = {
      kind,
      target: { filter: { zone, controller: "mine" }, count: 1 },
      ...(kind === "return" && { to: "deckBottom" }),
      raw: "By paying 1 card",
    };
    const plays = {
      kind: "PlayWithoutCost",
      target: selfTarget,
      from: [zone],
      payCost: false,
      cost,
      optional: true,
      abortOnDecline: true,
    };
    return setupCustomScriptMatch({
      cards: { source: { effects: [{ trigger: "Main", ...residence, actions: [plays] }] }, ...cards },
      board: ({ source, other }) => ({
        0: { [zone]: [{ card: source, as: "source" }, ...Array<string>(others).fill(other)] },
      }),
    });
  };

  it.each(zones)("cannot pay for itself from the $zone", async (location) => {
    const match = setupSelfPlay(location, 0);
    await match.ready();
    expect(observe(match.engine).activatableEffects(match.inst("source"))).toEqual([]);
  });

  it.each(zones)("is played from the $zone when another card pays", async (location) => {
    const match = setupSelfPlay(location, 1);
    await match.ready();
    const { instanceId } = match.inst("source");
    const [effect] = observe(match.engine).activatableEffects(match.inst("source"));
    expect(
      match.engine.applyIntent(0, {
        type: "activateEffect",
        sourceInstanceId: instanceId,
        effectKey: effect!.effectKey,
      }),
    ).toEqual({ ok: true });
    await match.resolve();
    const [player] = match.state.players;
    expect(player!.battleArea.map(({ topCard }) => topCard.instanceId)).toEqual([instanceId]);
    expect(player![location.zone]).toHaveLength(0);
  });
});

describe("a cost that trashes up to a number of cards", () => {
  const cost = {
    kind: "trash",
    target: { filter: { zone: "hand", controller: "mine" }, count: 3, upTo: true, minimum: 1 },
    raw: "By trashing up to 3 cards in your hand",
  };
  const paidDraw = (scaling?: object) => ({
    ...draws(1),
    cost,
    ...(scaling && { scaling }),
    optional: true,
    abortOnDecline: true,
  });

  it.each([
    { rule: "once without a count", scaling: undefined, drawn: 1 },
    { rule: "for each card paid", scaling: { per: 1, unit: "cards", usePaidCount: true }, drawn: 3 },
    { rule: "for every 2 cards paid", scaling: { per: 2, unit: "cards", usePaidCount: true }, drawn: 1 },
    {
      rule: "for each card in the trash",
      scaling: { per: 1, unit: "trash", filter: { zone: "trash", controller: "mine" } },
      drawn: 3,
    },
  ])("draws $rule", async ({ scaling, drawn }) => {
    const match = setupOnPlay({ action: paidDraw(scaling), hand: 3 });
    await match.play("source");
    expect(match.state.players[0]!.trash).toHaveLength(3);
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });
});

describe("trashing up to a number of cards from the top of the deck", () => {
  const trashes = { kind: "TrashTopDeck", controller: "mine", amount: 3, upTo: true };

  it.each([
    { choice: 0, optional: false, trashed: 0 },
    { choice: 2, optional: false, trashed: 2 },
    { choice: 0, optional: true, trashed: 1 },
    { choice: 2, optional: true, trashed: 3 },
  ])("trashes $trashed cards for choice $choice (optional: $optional)", async ({ choice, optional, trashed }) => {
    const match = setupOnPlay({ action: { ...trashes, optional }, preferOptionIndex: choice });
    await match.play("source");
    expect(match.state.players[0]!.trash).toHaveLength(trashed);
    expect(match.state.players[0]!.deck).toHaveLength(8 - trashed);
  });
});

describe("a count of digivolution cards under several Digimon", () => {
  it.each([
    { unit: "digivolutionCardsOfAllFiltered", drawn: 5 },
    { unit: "digivolutionCardsOfFiltered", drawn: 3 },
  ])("draws $drawn cards for $unit", async ({ unit, drawn }) => {
    const filter = { controller: "mine", nameOrTrait: [{ tokens: ["Quiet Pebble"], match: "nameExact" }] };
    const match = setupCustomScriptMatch({
      cards: {
        source: { effects: [{ trigger: "OnPlay", actions: [{ ...draws(1), scaling: { per: 1, unit, filter } }] }] },
        stranger: { name: "Far Boulder" },
        ...cards,
      },
      board: ({ source, other, stranger }) => ({
        0: {
          hand: [{ card: source, as: "source" }],
          battleArea: [
            { card: other, under: [stranger, stranger] },
            { card: other, under: [stranger, stranger, stranger] },
            { card: stranger, under: [other, other, other, other] },
          ],
          deck: Array<string>(9).fill(other),
        },
      }),
    });
    await match.play("source");
    expect(match.state.players[0]!.hand).toHaveLength(drawn);
  });
});
