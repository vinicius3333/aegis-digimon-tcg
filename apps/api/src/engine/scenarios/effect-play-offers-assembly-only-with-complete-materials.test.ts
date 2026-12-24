import { describe, expect, it } from "vitest";
import { EffectTiming, Phase } from "@aegis/shared/schema/enums";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine } from "#api/engine/testkit/harness";
import "#api/cards/index";

const incompleteChronicle = ["EX13-049", "EX13-057", "EX13-049", "EX13-049", "BT20-053", "BT20-048"];

async function assemblyOffers({ card, trash }: { card: string; trash: string[] }) {
  const s = setupEngine(
    {
      0: {
        battleArea: [{ card: "EX13-060", as: "alphamon" }],
        hand: [{ card, as: "played" }],
        trash,
        deck: ["BT1-009", "BT1-009"],
      },
      1: { deck: ["BT1-009", "BT1-009"], security: 3 },
    },
    { autoAcceptOptional: true, autoSelectCards: true, autoChooseOption: true },
  );
  s.state.memory = 10;
  await s.ready();
  s.state.phase = Phase.Main;
  await advance(s.engine).fire(EffectTiming.EndOfYourTurn, s.perm("alphamon"));
  const played = s.state.players[0]!.battleArea.some(
    ({ topCard }) => topCard.instanceId === s.inst("played").instanceId,
  );
  return { played, offers: s.decisions.filter(({ req }) => req.options?.assemblyCardId === card).length };
}

describe("Assembly on a card played by an effect", () => {
  it("is not offered when the trash has no level 4 material", async () => {
    expect(await assemblyOffers({ card: "BT27-015", trash: incompleteChronicle })).toEqual({ played: true, offers: 0 });
  });

  it("is offered once the trash completes the recipe", async () => {
    expect(await assemblyOffers({ card: "BT27-015", trash: [...incompleteChronicle, "BT20-051"] })).toEqual({
      played: true,
      offers: 1,
    });
  });
});
