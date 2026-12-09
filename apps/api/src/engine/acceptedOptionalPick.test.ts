import { Phase } from "@aegis/shared";
import { describe, expect, it } from "vitest";
import "../cards/index.js";
import { setupEngine, settle } from "./testkit/harness.js";
import { observe } from "./testkit/observe.js";

type Setup = ReturnType<typeof setupEngine>;

function pickFrom(s: Setup, sourceCardId: string) {
  return s.decisions.find(
    ({ req }) => (req.kind === "selectCards" || req.kind === "chooseTargets") && req.sourceCardId === sourceCardId,
  )?.req;
}

describe("accepted optional picks (Discord 1555073882145423380)", () => {
  async function hydramonSuspendPick() {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "EX3-043", as: "base" }], hand: [{ card: "EX3-045", as: "hydramon" }] },
        1: {
          battleArea: [
            { card: "BT1-028", as: "first" },
            { card: "BT1-029", as: "second" },
          ],
        },
      },
      { autoAcceptOptional: true },
    );
    s.state.memory = 5;
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "digivolve",
        permanentId: s.perm("base").permanentId,
        instanceId: s.inst("hydramon").instanceId,
      }),
    ).toEqual({ ok: true });
    await settle(() => pickFrom(s, "EX3-045") !== undefined);
    return { s, pick: pickFrom(s, "EX3-045")! };
  }

  async function greymonReturnPick() {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "AD1-001", as: "greymon" }],
          trash: [
            { card: "BT1-010", as: "agumon" },
            { card: "BT1-015", as: "greymonCard" },
            { card: "BT1-036", as: "garurumonCard" },
          ],
        },
      },
      { autoAcceptOptional: true },
    );
    s.state.memory = 10;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("greymon").instanceId })).toEqual({
      ok: true,
    });
    await settle(() => pickFrom(s, "AD1-001") !== undefined);
    return { s, pick: pickFrom(s, "AD1-001")! };
  }

  it("lets the controller decline Suspend through its optional target pick", async () => {
    const { s, pick } = await hydramonSuspendPick();
    expect(pick.kind).toBe("chooseTargets");
    expect(pick.options).toMatchObject({ min: 0, max: 1, purpose: "optionalTarget" });

    const response = { kind: "chooseTargets" as const, instanceIds: [] as string[] };
    expect(s.engine.applyIntent(0, { type: "respondDecision", decisionId: pick.decisionId, response })).toEqual({
      ok: true,
    });
    await settle(() => s.state.pendingDecision === undefined);
    expect(s.perm("first").isSuspended).toBe(false);
    expect(s.perm("second").isSuspended).toBe(false);
  });

  it("rejects an accepted pick that names only cards it did not offer", async () => {
    const { s, pick } = await greymonReturnPick();
    expect(pick.kind).toBe("selectCards");
    expect(pick.options).toMatchObject({ min: 0, max: 1, purpose: "acceptedOptional" });
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: pick.decisionId,
        response: { kind: "selectCards", instanceIds: ["not-offered"] },
      }).ok,
    ).toBe(false);
    expect(s.state.pendingDecision?.decisionId).toBe(pick.decisionId);

    expect(s.state.players[0]!.trash).toHaveLength(3);
    expect(
      s.engine.applyIntent(0, {
        type: "respondDecision",
        decisionId: pick.decisionId,
        response: { kind: "selectCards", instanceIds: [] },
      }),
    ).toEqual({ ok: true });
    await settle(() => s.state.pendingDecision === undefined);
  });

  it("lets the attacker back out of an accepted attack redirect and keep the original target", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "BT11-026", as: "host", under: ["ST26-02"], dp: 7000 }] },
        1: {
          battleArea: [
            { card: "BT1-027", as: "first" },
            { card: "BT1-028", as: "second" },
          ],
          security: ["BT1-028", "BT1-028", "BT1-028"],
        },
      },
      { autoAcceptOptional: true },
    );
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("host").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    const tiedIds = [s.perm("first").permanentId, s.perm("second").permanentId];
    const redirectPick = () => s.decisions.find(({ seat, req }) => seat === 0 && req.kind === "chooseTargets")?.req;
    await settle(() => redirectPick() !== undefined);
    const pick = redirectPick()!;
    expect(pick.options).toMatchObject({ min: 0, max: 1, purpose: "acceptedOptional" });
    expect(pick.options?.candidateInstanceIds).toHaveLength(2);

    const response = { kind: "chooseTargets" as const, instanceIds: [] as string[] };
    expect(s.engine.applyIntent(0, { type: "respondDecision", decisionId: pick.decisionId, response })).toEqual({
      ok: true,
    });
    await settle(() => s.state.phase === Phase.Main && !observe(s.engine).isAttacking(), 5000);
    expect(s.state.players[1]!.battleArea.map(({ permanentId }) => permanentId)).toEqual(tiedIds);
    expect(s.state.players[1]!.security).toHaveLength(2);
  });

  it("lets the attacker back out of an accepted attack redirect with a single new target", async () => {
    const s = setupEngine(
      {
        0: { battleArea: [{ card: "BT11-026", as: "host", under: ["ST26-02"], dp: 7000 }] },
        1: { battleArea: [{ card: "BT1-027", as: "only" }], security: ["BT1-028", "BT1-028", "BT1-028"] },
      },
      { autoAcceptOptional: true },
    );
    await s.ready();
    expect(
      s.engine.applyIntent(0, {
        type: "attack",
        attackerPermanentId: s.perm("host").permanentId,
        target: { kind: "player" },
      }),
    ).toEqual({ ok: true });
    const redirectPick = () => s.decisions.find(({ seat, req }) => seat === 0 && req.kind === "chooseTargets")?.req;
    await settle(() => redirectPick() !== undefined);
    const pick = redirectPick()!;
    expect(pick.options).toMatchObject({ min: 0, max: 1, purpose: "acceptedOptional" });
    expect(pick.options?.candidateInstanceIds).toHaveLength(1);

    const response = { kind: "chooseTargets" as const, instanceIds: [] as string[] };
    expect(s.engine.applyIntent(0, { type: "respondDecision", decisionId: pick.decisionId, response })).toEqual({
      ok: true,
    });
    await settle(() => s.state.phase === Phase.Main && !observe(s.engine).isAttacking(), 5000);
    expect(s.state.players[1]!.battleArea.map(({ permanentId }) => permanentId)).toEqual([s.perm("only").permanentId]);
    expect(s.state.players[1]!.security).toHaveLength(2);
  });

  it("lets the controller back out of an accepted Return from the trash", async () => {
    const { s, pick } = await greymonReturnPick();
    expect(pick.kind).toBe("selectCards");
    expect(pick.options).toMatchObject({ min: 0, max: 1, purpose: "acceptedOptional" });

    const response = { kind: "selectCards" as const, instanceIds: [] as string[] };
    expect(s.engine.applyIntent(0, { type: "respondDecision", decisionId: pick.decisionId, response })).toEqual({
      ok: true,
    });
    await settle(() => s.state.pendingDecision === undefined);
    expect(s.state.players[0]!.trash.map(({ instanceId }) => instanceId).sort()).toEqual(
      [s.inst("agumon").instanceId, s.inst("greymonCard").instanceId, s.inst("garurumonCard").instanceId].sort(),
    );
    expect(s.state.players[0]!.hand).toHaveLength(0);
  });
});
