// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createAnimationQueue, type AnimationQueueMode } from "@/game/animationQueue";
import { createPresentationGate } from "@/game/match/presentationGate";
import { shieldBreakStep } from "@/game/match/steps/shieldBreakStep";
import { createPerkStep } from "@/game/perks/createPerkStep";
import { listPerkScenes } from "@/game/perks/listPerkScenes";
import type { PerkCue } from "@/game/perks/PerkCue";
import { buildSecurityBreakScene } from "@/game/securityClash";
import { TIMINGS } from "@/game/timings";

const tick = 16;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function playPerkScenes(mode: AnimationQueueMode = "drain") {
  const queue = createAnimationQueue({ mode });
  const gate = createPresentationGate();
  let shown: PerkCue | undefined;
  const setPerkCue: Parameters<typeof createPerkStep>[0]["setPerkCue"] = (next) => {
    shown = typeof next === "function" ? next(shown) : next;
  };
  const scenes = listPerkScenes([
    { kind: "perkTaken", seat: 0, perk: "all-out", reason: "comeback" },
    { kind: "perkTriggered", seat: 0, perk: "resources" },
    { kind: "perkTriggered", seat: 0, perk: "surprise-box", card: { cardId: "BT1-010", to: "hand" } },
  ]);
  for (const [index, event] of scenes.entries()) {
    queue.enqueue(createPerkStep({ key: `${index}`, event, gate: index === 1 ? gate : undefined, queue, setPerkCue }));
  }
  return { queue, gate, isHolding: () => queue.hasPendingStep(() => true), shownPerk: () => shown?.event.perk };
}

it("shows the flip after the banner and holds what follows, also with reduced motion", async () => {
  const { gate, isHolding, shownPerk } = playPerkScenes();
  await vi.advanceTimersByTimeAsync(tick);
  expect(shownPerk()).toBe("all-out");
  await vi.advanceTimersByTimeAsync(TIMINGS.perkFlash + tick);
  expect([shownPerk(), isHolding(), gate.open]).toEqual(["surprise-box", true, false]);
  await vi.advanceTimersByTimeAsync(TIMINGS.anomalyScene);
  expect([shownPerk(), isHolding(), gate.open]).toEqual([undefined, false, true]);
});

it("ends only the scene on screen when the player presses", async () => {
  const { gate, shownPerk } = playPerkScenes();
  await vi.advanceTimersByTimeAsync(tick);
  window.dispatchEvent(new Event("pointerdown"));
  await vi.advanceTimersByTimeAsync(tick);
  expect([shownPerk(), gate.open]).toEqual(["surprise-box", false]);
  window.dispatchEvent(new Event("keydown"));
  await vi.advanceTimersByTimeAsync(0);
  expect([shownPerk(), gate.open]).toEqual([undefined, true]);
});

it("waits until the opening security cards are dealt", async () => {
  const { queue, shownPerk } = playPerkScenes("live");
  queue.enqueue({ id: "deal", track: "securityDeal-0", run: (context) => context.wait(700) });
  await vi.advanceTimersByTimeAsync(690);
  expect(shownPerk()).toBeUndefined();
  await vi.advanceTimersByTimeAsync(40);
  expect(shownPerk()).toBe("all-out");
});

it("keeps a scene that is still waiting when a fast attack breaks a shield", async () => {
  const { queue, shownPerk } = playPerkScenes("live");
  queue.enqueue(
    shieldBreakStep({
      queue,
      setSecurityBreak: () => undefined,
      setSecurityHitSeat: () => undefined,
      scene: buildSecurityBreakScene({ key: 1, defenderSeat: 1, viewerSeat: 0 }),
    }),
  );
  await vi.advanceTimersByTimeAsync(tick + TIMINGS.perkFlash + tick);
  expect(shownPerk()).toBe("surprise-box");
});
