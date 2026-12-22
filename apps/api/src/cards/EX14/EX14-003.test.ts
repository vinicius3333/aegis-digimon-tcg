import { expect, it } from "vitest";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine } from "#api/engine/testkit/harness";
import "#api/cards/index";

it("Kapurimon draws and discards at the end of the opponent's turn, and the discard counts as theirs", async () => {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX14-030", as: "host", under: ["EX14-003"] }],
        hand: ["BT1-009"],
        trash: ["EX14-056"],
        deck: Array(6).fill("BT1-010"),
      },
      1: { deck: Array(6).fill("BT1-010"), hand: ["BT1-009"] },
    },
    { autoSelectCards: true, autoAcceptOptional: true, autoOrderCards: true, autoChooseOption: true },
  );
  s.state.turnSeat = 0;
  s.state.memory = 3;
  await s.ready();
  await advance(s.engine).runTurn(0);
  expect(s.perm("host").topCard.cardId).toBe("EX14-030");
  const afterOwnTurn = s.state.players[0]!.trash.length;
  s.state.turnSeat = 1;
  s.state.memory = 3;
  await advance(s.engine).runTurn(1);
  expect(s.perm("host").topCard.cardId).toBe("EX14-056");
  expect(s.state.players[0]!.trash).toHaveLength(afterOwnTurn);
  expect(s.state.players[0]!.trash.map((card) => card.cardId)).not.toContain("EX14-056");
});
