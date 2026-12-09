import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runReplay } from "#api/replays/inputs/run";
import type { ReplayRecord } from "#api/replays/inputs/types";

const fixture = new URL("./attackTargetRequiresSuspension.replay.json", import.meta.url);
const record = JSON.parse(readFileSync(fixture, "utf8")) as ReplayRecord;

const RYUGUMON_WITH_INHERITED_EXECUTE = "perm-3";
const UNSUSPENDED_ALPHAMON_OURYUKEN = "perm-1";
const DECLINED_EXECUTE_ATTACK_INPUT = 36;
const NEXT_TURN_ATTACK_INPUT = 42;

function permanent(state: Awaited<ReturnType<typeof runReplay>>["state"], permanentId: string) {
  const found = [...state.players]
    .flatMap((player) => [...player.battleArea])
    .find((p) => p.permanentId === permanentId);
  if (found === undefined) throw new Error(`Missing ${permanentId}`);
  return found;
}

describe("declining an Execute attack does not keep its unsuspended-target permission", () => {
  it("offers the Execute attack at end of turn, which the player declines", async () => {
    const { divergences, state } = await runReplay(record, { untilInput: DECLINED_EXECUTE_ATTACK_INPUT });

    expect(divergences).toEqual([]);
    expect(state.pendingDecision?.payloadJson).toContain("＜Execute＞");
  });

  it("only offers suspended Digimon as targets for a normal attack on the next turn", async () => {
    const { divergences, state } = await runReplay(record, { untilInput: NEXT_TURN_ATTACK_INPUT });
    const attacker = permanent(state, RYUGUMON_WITH_INHERITED_EXECUTE);

    expect(divergences).toEqual([]);
    expect(permanent(state, UNSUSPENDED_ALPHAMON_OURYUKEN).isSuspended).toBe(false);
    expect([...attacker.attackablePermanentIds]).not.toContain(UNSUSPENDED_ALPHAMON_OURYUKEN);
    expect(attacker.canAttackPlayer).toBe(true);
  });
});
