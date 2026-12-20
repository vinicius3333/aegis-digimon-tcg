import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine, settle } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("Tokomon draws then trashes once when another of your Digimon is deleted, ignoring opposing deletions", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [
          { card: "BT1-010", as: "host", under: ["EX14-004"] },
          { card: "BT1-009", as: "first" },
          { card: "BT1-009", as: "second" },
        ],
        deck: ["BT1-011", "BT1-012"],
      },
      1: { battleArea: [{ card: "BT1-009", as: "rival" }] },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  await s.ready();
  await advance(s.engine).verb.deletePermanent([s.perm("rival").permanentId], "byEffect");
  await settle();
  expect(s.state.players[0]!.deck).toHaveLength(2);
  await advance(s.engine).verb.deletePermanent([s.perm("first").permanentId], "byEffect");
  await settle();
  await advance(s.engine).verb.deletePermanent([s.perm("second").permanentId], "byEffect");
  await settle();
  expect(s.state.players[0]!.deck).toHaveLength(1);
  expect(s.state.players[0]!.hand).toHaveLength(0);
  expect(s.state.players[0]!.trash.map((card) => card.cardId)).toContain("BT1-011");
});
