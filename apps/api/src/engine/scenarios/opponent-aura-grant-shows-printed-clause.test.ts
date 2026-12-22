import { describe, expect, it } from "vitest";
import { setupEngine, settle } from "../testkit/harness.js";
import "../../cards/index.js";

const GRANTED_CLAUSE = "[On Deletion] Lose 1 memory.";

describe("a triggered effect granted to every opposing Digimon", () => {
  it("shows the clause printed on the granting card and never an engine label", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "BT15-078", as: "granter" }], deck: ["BT1-009", "BT1-009"] },
        1: {
          battleArea: [{ card: "BT1-009", as: "recipient" }],
          trash: [{ card: "BT15-070", as: "played" }],
          deck: ["BT1-009", "BT1-009", "BT1-009"],
        },
      },
      { autoAcceptOptional: true, autoSelectCards: true, autoOrderTriggers: true },
    );
    s.state.turnSeat = 0;
    s.state.memory = 3;
    await s.ready();

    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("granter").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.players[1]!.trash.some(({ instanceId }) => instanceId === s.inst("played").instanceId));

    expect([...s.perm("recipient").grantedEffectTexts]).toEqual([GRANTED_CLAUSE]);
    const descriptions = s.events.flatMap((event) => ("description" in event ? [event.description] : []));
    expect(descriptions).toContain(`[Granted] ${GRANTED_CLAUSE}`);
    expect(descriptions.filter((description) => description?.includes("GrantAura"))).toEqual([]);
  });
});
