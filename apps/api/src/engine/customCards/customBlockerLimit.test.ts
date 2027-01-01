import { settle } from "#api/engine/testkit/harness";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import { describe, expect, it } from "vitest";
import "#api/cards/index";

const thisDigimon = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const blocker = { trigger: "Static", keywords: [{ keyword: "Blocker", raw: "<Blocker>" }], actions: [] };
const sneaks = {
  kind: "Restrict",
  target: thisDigimon,
  restriction: "cantBeBlocked",
  blockers: { kind: ["Digimon"], dp: { op: "lte", value: 5000 } },
  duration: "permanent",
};

function setupAttack({ grows = false }: { grows?: boolean } = {}) {
  const grow = { kind: "ModifyDP", target: thisDigimon, amount: 3000, duration: "permanent" };
  return setupCustomScriptMatch({
    cards: {
      attacker: { dp: 6000, effects: [{ trigger: "YourTurn", actions: [sneaks] }] },
      small: { dp: 5000, effects: [blocker, ...(grows ? [{ trigger: "AllTurns", actions: [grow] }] : [])] },
      large: { dp: 6000, effects: [blocker] },
      other: { name: "Quiet Pebble" },
    },
    board: ({ attacker, small, large, other }) => ({
      0: { battleArea: [{ card: attacker, as: "attacker" }] },
      1: {
        battleArea: [
          { card: small, as: "small" },
          { card: large, as: "large" },
        ],
        security: [other],
      },
    }),
  });
}

async function readBlockers(match: ReturnType<typeof setupAttack>): Promise<readonly string[]> {
  await match.ready();
  const attackerPermanentId = match.perm("attacker").permanentId;
  expect(match.engine.applyIntent(0, { type: "attack", attackerPermanentId, target: { kind: "player" } }).ok).toBe(
    true,
  );
  await settle(() => match.events.some(({ kind }) => kind === "blockWindowOpened"));
  const window = match.events.find((event) => event.kind === "blockWindowOpened");
  return window?.kind === "blockWindowOpened" ? window.eligibleBlockerIds : [];
}

describe("a Digimon that small Digimon can't block", () => {
  it("lets only the larger Digimon block", async () => {
    const match = setupAttack();
    expect(await readBlockers(match)).toEqual([match.perm("large").permanentId]);
    const blockerPermanentId = match.perm("small").permanentId;
    expect(match.engine.applyIntent(1, { type: "declareBlock", blockerPermanentId }).ok).toBe(false);
  });

  it("reads the DP the blocker has now", async () => {
    const match = setupAttack({ grows: true });
    expect(await readBlockers(match)).toHaveLength(2);
  });
});
