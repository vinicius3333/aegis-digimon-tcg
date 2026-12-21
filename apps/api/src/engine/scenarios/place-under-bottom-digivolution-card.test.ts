import { EffectTiming, type Action } from "@aegis/shared";
import { describe, expect, it } from "vitest";
import { registeredCompiledCards } from "#api/engine/effects/interpreter/compiledCards";
import { advance } from "#api/engine/testkit/advance";
import { setupEngine } from "#api/engine/testkit/harness";
import "#api/cards/index";

type PlaceUnderAction = Extract<Action, { kind: "PlaceUnder" }>;

function placeUnderActions(node: unknown): PlaceUnderAction[] {
  if (Array.isArray(node)) return node.flatMap(placeUnderActions);
  if (typeof node !== "object" || node === null) return [];
  const nested = Object.values(node).flatMap(placeUnderActions);
  return (node as { kind?: unknown }).kind === "PlaceUnder" ? [node as PlaceUnderAction, ...nested] : nested;
}

describe("placing a card as the bottom digivolution card", () => {
  it("puts Soul Digitalization's X Antibody card below every existing digivolution card", async () => {
    const preferred: string[] = [];
    const s = setupEngine(
      {
        0: {
          battleArea: [
            {
              card: "BT9-062",
              as: "host",
              under: [
                { card: "BT9-074", as: "bottomSource" },
                { card: "BT1-009", as: "upperSource" },
              ],
            },
          ],
          security: [{ card: "BT9-105", as: "option", faceUp: true }],
          deck: [{ card: "BT9-064", as: "reference" }, "BT9-074", "BT1-001"],
        },
        1: { battleArea: [{ card: "BT9-045", as: "target" }] },
      },
      { autoSelectCards: true, preferInstanceIds: preferred },
    );
    preferred.push(s.inst("reference").instanceId, s.perm("target").permanentId, s.perm("host").permanentId);

    await advance(s.engine).fireForInstance(EffectTiming.SecuritySkill, s.inst("option"));

    expect(s.perm("host").topCard.cardId).toBe("BT9-062");
    expect(s.perm("host").stack.map(({ instanceId }) => instanceId)).toEqual([
      s.inst("reference").instanceId,
      s.inst("bottomSource").instanceId,
      s.inst("upperSource").instanceId,
    ]);
  });

  it("gives every printed bottom placement an explicit bottom position", () => {
    const violations = [...registeredCompiledCards.entries()].flatMap(([cardId, compiled]) =>
      placeUnderActions(compiled.effects)
        .filter((action) => action.position === undefined && action.asTop !== true && action.fromEggDeck !== true)
        .filter((action) => /bottom digivolution card/i.test(`${action.effectTextPart ?? ""} ${action.raw ?? ""}`))
        .map(() => cardId),
    );

    expect([...new Set(violations)].sort()).toEqual([]);
  });
});
