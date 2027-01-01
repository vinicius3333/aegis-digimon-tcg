import { settle } from "#api/engine/testkit/harness";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { describe, expect, it } from "vitest";
import "#api/cards/index";

const foes = { filter: { controller: "opponent", kind: ["Digimon"] }, count: "all" };
const draws = { kind: "Draw", amount: 1, controller: "mine" };
const locks = { kind: "DisableTimingEffect", target: foes, timings: ["onDeletion"], duration: "permanent" };
const deletes = { kind: "Delete", target: foes };
const weakens = { kind: "ModifyDP", target: foes, amount: -15000, duration: "forTheTurn" };
const grants = {
  kind: "GainTriggeredEffect",
  target: foes,
  gainedTrigger: "OnDeletion",
  gainedActions: [draws],
  duration: "forTheTurn",
};

type MatchParams = { lockTrigger?: "YourTurn" | "OpponentsTurn"; played?: object[]; dies?: object };

function setupDeletion({ lockTrigger = "YourTurn", played = [], dies = { actions: [draws] } }: MatchParams) {
  return setupCustomScriptMatch({
    cards: {
      keeper: { dp: 12000, effects: [{ trigger: lockTrigger, actions: [locks] }] },
      source: { playCost: 0, effects: [{ trigger: "OnPlay", actions: played }] },
      victim: { dp: 3000, effects: [{ trigger: "OnDeletion", ...dies }] },
      other: { name: "Quiet Pebble" },
    },
    board: ({ keeper, source, victim, other }) => ({
      0: { battleArea: [{ card: keeper, as: "keeper" }], hand: [{ card: source, as: "source" }] },
      1: { battleArea: [{ card: victim, as: "victim", suspended: true }], deck: [other, other, other] },
    }),
  });
}

describe("a Digimon that can't activate On Deletion effects", () => {
  it.each([
    { rule: "an effect", played: [deletes] },
    { rule: "0 DP", played: [weakens] },
  ])("draws nothing when $rule deletes it", async ({ played }) => {
    const match = setupDeletion({ played });
    await match.play("source");
    expect(match.state.players[1]).toMatchObject({ battleArea: { length: 0 }, hand: { length: 0 } });
  });

  it("draws nothing when a battle deletes it", async () => {
    const match = setupDeletion({});
    await match.ready();
    const attackerPermanentId = match.perm("keeper").permanentId;
    const target = { kind: "permanent" as const, permanentId: match.perm("victim").permanentId };
    expect(match.engine.applyIntent(0, { type: "attack", attackerPermanentId, target }).ok).toBe(true);
    await settle(() => match.state.players[1]!.battleArea.length === 0);
    await match.resolve();
    expect(match.state.players[1]!.hand).toHaveLength(0);
  });

  it("also loses an On Deletion effect it gained", async () => {
    const match = setupDeletion({ played: [grants, deletes], dies: { actions: [] } });
    await match.play("source");
    expect(match.state.players[1]!.hand).toHaveLength(0);
  });

  it("activates them again outside the turn of the rule", async () => {
    const match = setupDeletion({ lockTrigger: "OpponentsTurn", played: [grants, deletes] });
    await match.play("source");
    expect(match.state.players[1]!.hand).toHaveLength(2);
  });
});
