import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { observe } from "#api/engine/testkit/observe";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

const LOCK = "unsuspendDuringOwnUnsuspendPhase";

it.each([true, false])(
  "Witchmon suspends an opposing Digimon and locks it by trashing a hand card (hand=%s)",
  async (withHand) => {
    const s = setupEngine(
      {
        0: {
          hand: [{ card: "EX14-044", as: "witchmon" }, ...(withHand ? [{ card: "BT1-009", as: "spare" }] : [])],
        },
        1: { battleArea: [{ card: "BT1-013", as: "victim" }] },
      },
      { autoSelectCards: true, autoAcceptOptional: true, autoChooseOption: true },
    );
    s.state.memory = 10;
    await s.ready();
    expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("witchmon").instanceId }).ok).toBe(true);
    await settle(() => s.state.pendingDecision === undefined && s.perm("victim").isSuspended);
    const victimId = s.perm("victim").permanentId;
    expect(observe(s.engine).isRestricted(victimId, LOCK)).toBe(withHand);
    expect(s.state.players[0]!.hand).toHaveLength(0);
    expect(s.state.players[0]!.trash.map((card) => card.cardId)).toEqual(withHand ? ["BT1-009"] : []);
    expect(observe(s.engine).hasKeyword(s.perm("witchmon"), "Retaliation")).toBe(true);
  },
);

it("Witchmon repeats the suspend on deletion", async () => {
  const s = setupEngine(
    {
      0: { battleArea: [{ card: "EX14-044", as: "witchmon" }] },
      1: { battleArea: [{ card: "BT1-013", as: "victim" }] },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoChooseOption: true },
  );
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("witchmon").permanentId], "byEffect");
  await settle(() => s.state.pendingDecision === undefined && s.perm("victim").isSuspended);
  expect(s.perm("victim").isSuspended).toBe(true);
});

it("Witchmon emphasizes its suspend clause while asking for the target", async () => {
  const s = setupEngine({
    0: { hand: [{ card: "EX14-044", as: "witchmon" }] },
    1: { battleArea: [{ card: "BT1-013" }, { card: "BT1-020" }] },
  });
  s.state.memory = 10;
  await s.ready();
  expect(s.engine.applyIntent(0, { type: "playCard", instanceId: s.inst("witchmon").instanceId }).ok).toBe(true);
  await settle(() => s.state.pendingDecision?.kind === "chooseTargets");
  expect(JSON.parse(s.state.pendingDecision!.payloadJson)).toMatchObject({
    targetFate: "suspend",
    effectTextEmphasis: "Suspend 1 of your opponent's Digimon.",
  });
});
