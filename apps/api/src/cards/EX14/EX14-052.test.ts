import { expect, it } from "vitest";
import { EffectTiming } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("LadyDevimon trashes a hand card to play a cost 4 Lust card, then deletes a level 4 Digimon once", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-052", as: "host" }],
        hand: [{ card: "BT1-009", as: "spare" }],
        trash: [
          { card: "EX14-044", as: "tooCostly" },
          { card: "EX14-039", as: "tsukaimon" },
        ],
        deck: ["BT1-010", "BT1-011", "BT1-012"],
      },
      1: {
        battleArea: [
          { card: "BT3-083", as: "level4" },
          { card: "BT1-013", as: "level3" },
        ],
      },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  const host = s.perm("host");
  await advance(s.engine).fire(EffectTiming.WhenDigivolving, host);
  await settle(() => s.state.pendingDecision === undefined);
  await advance(s.engine).fireForPermanent(EffectTiming.OnUseAttack, host, { attackerPermanentId: host.permanentId });
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).toEqual(["EX14-052", "EX14-039"]);
  expect(s.state.players[0]!.trash.map((card) => card.instanceId)).toContain(s.inst("spare").instanceId);
  expect(s.state.players[0]!.trash.map((card) => card.instanceId)).toContain(s.inst("tooCostly").instanceId);
  expect(s.state.players[1]!.battleArea).toHaveLength(1);
});

it("LadyDevimon's inherited effect plays a level 4 Lust Digimon from trash only on the opponent's turn", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [
          { card: "BT1-020", as: "host", under: ["EX14-052"] },
          { card: "BT1-009", as: "victim" },
          { card: "BT1-009", as: "laterVictim" },
        ],
        trash: [
          { card: "EX14-052", as: "tooHigh" },
          { card: "EX14-044", as: "witchmon" },
        ],
      },
      1: { battleArea: [{ card: "BT1-013", as: "rival" }] },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("victim").permanentId], "byEffect");
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).not.toContain("EX14-044");
  s.state.turnSeat = 1;
  await advance(s.engine).verb.deletePermanent([s.perm("laterVictim").permanentId], "byEffect");
  await settle(() => s.state.pendingDecision === undefined);
  expect(s.state.players[0]!.battleArea.map((p) => p.topCard.cardId)).toEqual(["BT1-020", "EX14-044"]);
  expect(s.state.players[0]!.trash.map((card) => card.instanceId)).toContain(s.inst("tooHigh").instanceId);
});
