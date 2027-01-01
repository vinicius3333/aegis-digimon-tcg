import type { SequencedServerEvent } from "@aegis/shared/protocol/events";
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { listHeldPerks } from "@/game/perks/listHeldPerks";
import { PerkButtons } from "@/game/perks/PerkButtons";
import type { PerkMatch } from "@/game/perks/PerkMatch";
import { Side } from "@/game/side";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(cleanup);

it("marks the perk that acted only on the side of its player", () => {
  const held = listHeldPerks({
    match: { viewer: ["resources", "fortress"], rival: ["resources"], anomaly: "brawl", stake: "full" },
    events: [],
    viewerSeat: 0,
  });
  render(
    <I18nProvider>
      {[Side.Viewer, undefined, Side.Opponent].map((side) => (
        <PerkButtons
          key={side ?? "both"}
          held={held}
          side={side}
          events={[{ kind: "perkTriggered", seat: 1, perk: "resources", seq: 7, batch: "turn", stateVersion: 1 }]}
          viewerSeat={0}
          opponentName="Ken"
          turnCount={4}
          onOpen={() => undefined}
        />
      ))}
    </I18nProvider>,
  );
  const acted = [...document.querySelectorAll("[data-acted]")];
  expect(acted.map((symbol) => symbol.closest("button")?.getAttribute("aria-label"))).toEqual([
    expect.stringContaining("Ken"),
  ]);
});

it("shows a perk that a player earned twice only once", () => {
  const held = listHeldPerks({
    match: { viewer: ["power", "power"], rival: [], stake: "full" },
    events: [],
    viewerSeat: 0,
  });
  expect(held).toEqual([{ perk: "power", side: Side.Viewer }]);
});

it("shows a comeback perk only while its effect lasts", () => {
  const place = { batch: "turn", stateVersion: 1 };
  const taken = [
    { kind: "perkTaken", seat: 1, perk: "all-out", reason: "comeback", seq: 1, ...place },
    { kind: "perkTaken", seat: 0, perk: "rescue", reason: "comeback", seq: 2, ...place },
  ] satisfies SequencedServerEvent[];
  const turnEnded: SequencedServerEvent = {
    kind: "turnEnded",
    endingSeat: 1,
    nextSeat: 0,
    turnCount: 4,
    seq: 3,
    ...place,
  };
  const match = { viewer: ["rescue", "all-out"], rival: ["all-out"], stake: "full" } satisfies PerkMatch;
  expect(listHeldPerks({ match, events: taken, viewerSeat: 0 })).toEqual([{ perk: "all-out", side: Side.Opponent }]);
  expect(listHeldPerks({ match, events: [...taken, turnEnded], viewerSeat: 0 })).toEqual([]);
});

it("counts down to the Giant wave and marks the turn it happens", () => {
  const held = listHeldPerks({
    match: { viewer: [], rival: [], anomaly: "giant-wave", stake: "full" },
    events: [],
    viewerSeat: 0,
  });
  const symbols = [1, 2, 3].map((turnCount) => {
    const { container } = render(
      <I18nProvider>
        <PerkButtons
          held={held}
          events={[]}
          viewerSeat={0}
          opponentName="Ken"
          turnCount={turnCount}
          onOpen={() => undefined}
        />
      </I18nProvider>,
    );
    const symbol = container.querySelector("button > span");
    return [symbol?.textContent, symbol?.hasAttribute("data-now")];
  });
  expect(symbols).toEqual([
    ["2", false],
    ["1", false],
    ["!", true],
  ]);
});
