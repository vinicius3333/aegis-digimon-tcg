import { expect, it } from "vitest";
import { describePerkTrigger } from "@/game/log/describePerkTrigger";
import { translator } from "@/i18n";

const describe = (event: Omit<Parameters<typeof describePerkTrigger>[0]["event"], "kind" | "seat">) =>
  describePerkTrigger({ event: { kind: "perkTriggered", seat: 0, ...event }, player: "Tai", t: translator("en") });

it("tells what an anomaly gave", () => {
  expect(describe({ perk: "surprise-box", card: { cardId: "BT1-009", to: "field" } })).toBe(
    "Tai revealed Monodramon (BT1-009) with Surprise box",
  );
  expect(describe({ perk: "roulette", bonus: "security" })).toBe("Roulette gave Tai: +1 security card");
  expect(describe({ perk: "giant-wave" })).toBe("Anomaly: Giant wave");
  expect(describe({ perk: "resources" })).toBe("Perk Resources helped Tai");
});
