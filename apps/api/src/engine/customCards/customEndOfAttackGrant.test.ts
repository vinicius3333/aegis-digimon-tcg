import { CardKind } from "@aegis/shared/schema/enums";
import { settle } from "#api/engine/testkit/harness";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { expect, it } from "vitest";
import "#api/cards/index";

const thisDigimon = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const grants = {
  kind: "GainTriggeredEffect",
  target: {
    filter: {
      controller: "mine",
      kind: ["Digimon"],
      nameOrTrait: [{ tokens: ["Tide Runner"], match: "nameExact" }],
    },
    count: 1,
  },
  gainedTrigger: "EndOfAttack",
  gainedActions: [{ kind: "Unsuspend", target: thisDigimon }],
  duration: "forTheTurn",
};
const dooms = {
  ...grants,
  target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
  gainedActions: [{ kind: "Delete", target: thisDigimon }],
  duration: "untilOpponentTurnEnd",
};

function setupAttack() {
  return setupCustomScriptMatch({
    memory: 10,
    cards: {
      source: { kind: CardKind.Tamer, playCost: 0, effects: [{ trigger: "OnPlay", actions: [grants] }] },
      runner: { name: "Tide Runner" },
      other: { name: "Quiet Pebble" },
    },
    board: ({ source, runner, other }) => ({
      0: {
        battleArea: [
          { card: runner, as: "runner" },
          { card: other, as: "other" },
        ],
        hand: [{ card: source, as: "source" }],
      },
      1: { security: [source, source, source, source] },
    }),
  });
}

async function attack(match: ReturnType<typeof setupAttack>, alias: string): Promise<boolean> {
  const attackerPermanentId = match.perm(alias).permanentId;
  const { security } = match.state.players[1]!;
  const before = security.length;
  expect(match.engine.applyIntent(0, { type: "attack", attackerPermanentId, target: { kind: "player" } }).ok).toBe(
    true,
  );
  await settle(() => security.length < before);
  await match.resolve();
  return match.perm(alias).isSuspended;
}

it("gives a Digimon an effect for the end of its own attacks this turn", async () => {
  const match = setupAttack();
  await match.play("source");
  expect(await attack(match, "other")).toBe(true);
  expect(await attack(match, "runner")).toBe(false);
  expect(await attack(match, "runner")).toBe(false);
  expect(match.perm("other").isSuspended).toBe(true);
});

it("deletes an opponent's Digimon at the end of its attack", async () => {
  const match = setupCustomScriptMatch({
    memory: 10,
    cards: {
      source: { playCost: 0, effects: [{ trigger: "OnPlay", actions: [dooms] }] },
      other: { kind: CardKind.Tamer },
    },
    board: ({ source, other }) => ({
      0: { hand: [{ card: source, as: "source" }], security: [other, other] },
      1: { battleArea: [{ card: source, as: "attacker" }] },
    }),
  });
  await match.play("source");
  const attackerPermanentId = match.perm("attacker").permanentId;
  match.state.turnSeat = 1;
  expect(match.engine.applyIntent(1, { type: "attack", attackerPermanentId, target: { kind: "player" } }).ok).toBe(
    true,
  );
  await settle(() => match.state.players[1]!.battleArea.length === 0);
  expect(match.state.players[1]!.trash).toHaveLength(1);
});
