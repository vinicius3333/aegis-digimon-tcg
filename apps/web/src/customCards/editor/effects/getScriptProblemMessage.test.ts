import { validateCustomScript } from "@aegis/shared/customCards/script/validateCustomScript";
import { expect, it } from "vitest";
import { getScriptProblemMessage } from "@/customCards/editor/effects/getScriptProblemMessage";
import { translator } from "@/i18n/translator";

const t = translator("en");

function getMessages(effect: unknown): string[] {
  const validation = validateCustomScript({ effects: [effect] });
  return validation.isValid ? [] : validation.problems.map((problem) => getScriptProblemMessage({ problem, t }));
}

it("says that custom cards cannot run a whole part without naming a script list", () => {
  expect(
    getMessages({ trigger: "OnPlay", isFromHand: true, actions: [{ kind: "Draw", controller: "mine", amount: 1 }] }),
  ).toEqual(["Custom cards cannot run this part of the effect. Remove it, or copy another effect."]);
});

it("names the value that does not work with the values around it", () => {
  const options = [[{ kind: "Draw", controller: "mine", amount: 1 }], [{ kind: "GainMemory", amount: 1 }]];
  expect(getMessages({ trigger: "OnPlay", actions: [{ kind: "Modal", choose: 3, options }] })).toEqual([
    "Aegis cannot run “choose” with the values around it. Change it or remove it.",
  ]);
});

it("names the information that an action misses", () => {
  expect(getMessages({ trigger: "OnPlay", actions: [{ kind: "Draw", amount: 1 }] })).toEqual([
    "Add controller to “actions”.",
  ]);
});
