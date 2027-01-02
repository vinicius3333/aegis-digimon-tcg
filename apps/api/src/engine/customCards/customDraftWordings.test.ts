import { CardKind } from "@aegis/shared/schema/enums";
import { beforeAll, describe, expect, it } from "vitest";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";
import { suggestScript } from "#api/customCards/suggestion/suggestScript";
import type { SuggestionIndex } from "#api/customCards/suggestion/SuggestionIndex";
import { setupCustomScriptMatch } from "#api/engine/testkit/setupCustomScriptMatch";
import "#api/cards/index";

const pebble = { name: "Quiet Pebble", types: ["Harbor"], level: 4, dp: 5000 };
const boulder = { name: "Loud Boulder", types: ["Harbor"], level: 4, dp: 5000 };

let index: SuggestionIndex;

beforeAll(async () => {
  index = await getSuggestionIndex();
}, 120_000);

async function readCard(effectText: string) {
  const { isComplete, script } = await suggestScript({ index, request: { effectText } });
  expect(isComplete).toBe(true);
  return { effectText, playCost: 0, ...(JSON.parse(script ?? "{}") as ScriptPiece) };
}

describe("effects that count, in the words of their authors", () => {
  it.each([0, 1, 2])("unsuspends one Digimon for each of %i Tamers", async (tamers) => {
    const source = await readCard("[On Play] Unsuspend 1 of your Digimon for each of your Tamers.");
    const match = setupCustomScriptMatch({
      cards: { source, pebble, tamer: { kind: CardKind.Tamer } },
      board: (ids) => ({
        0: {
          battleArea: [
            ...Array.from({ length: 3 }, () => ({ card: ids.pebble, suspended: true })),
            ...Array<string>(tamers).fill(ids.tamer),
          ],
          hand: [{ card: ids.source, as: "play" }],
        },
      }),
    });
    await match.play("play");
    const suspended = match.state.players[0]!.battleArea.filter(({ isSuspended }) => isSuspended);
    expect(suspended).toHaveLength(3 - tamers);
  });

  it("counts two cards with one name in the trash only once", async () => {
    const source = await readCard(
      "[All Turns] This Digimon gets +1000 DP for each [Harbor] trait card with a different name in your trash.",
    );
    const match = setupCustomScriptMatch({
      cards: { source: { ...source, dp: 3000 }, pebble, boulder },
      board: (ids) => ({
        0: { battleArea: [{ card: ids.source, as: "source" }], trash: [ids.pebble, ids.pebble, ids.boulder] },
      }),
    });
    await match.ready();
    await match.resolve();
    expect(match.perm("source").currentDP).toBe(5000);
  });

  it.each(["your", "your opponent's"])("sees a security card leave either stack: %s", async (seat) => {
    const source = await readCard("[All Turns] When a security card is removed, <Draw 1>.");
    const trasher = await readCard(`[On Play] Trash ${seat} top security card.`);
    const match = setupCustomScriptMatch({
      cards: { source, trasher, pebble },
      board: (ids) => ({
        0: {
          battleArea: [ids.source],
          hand: [{ card: ids.trasher, as: "play" }],
          security: [ids.pebble, ids.pebble],
          deck: [ids.pebble, ids.pebble],
        },
        1: { security: [ids.pebble, ids.pebble] },
      }),
    });
    await match.play("play");
    expect(match.state.players.map(({ security }) => security.length)).toEqual(seat === "your" ? [1, 2] : [2, 1]);
    expect(match.state.players[0]!.hand).toHaveLength(1);
  });
});
