// @vitest-environment jsdom
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "./scenarioHarness/testingLibrary";
import { endBreedingStep } from "./scenarioHarness/breedingStep";
import { tap } from "./scenarioHarness/tap";
import type { AegisJoinOptions } from "../src/net/types";
import { RED_DECK, BLUE_DECK } from "@aegis-api/engine/testDecks.js";
import { swapMainDeckCard } from "./scenarioHarness/decks";
import { scenario } from "./scenarioHarness/scenario";
import { startTestServer, type TestServer } from "./scenarioHarness/server";
import { joinHeadlessOpponent } from "./scenarioHarness/headlessOpponent";
import { decisionCandidates, findDecisionSurface, resolveNextTriggerThroughUi } from "./scenarioHarness/decisions";

// EX11-069 "Yuuki" (Purple/Red Tamer, playCost 4): accepting its "gain 1 memory"
// optional (see optionalDecision.scenario.test.tsx) pays a mandatory "trash 1 card
// in your hand" cost. With 4+ cards left in hand, the interpreter's generic cost
// picker (apps/api/src/engine/effects/interpreter.ts's pickLoose) cannot
// auto-resolve which one, so it raises a real "selectCards" decision — the same
// mechanism a reveal/search effect would use to offer a visible set of cards.
// Swapped 1:1 for RED_DECK's BT1-013 (same count, legal deck) so it lands in the
// array slot BT1-013 held under the shuffle.
const PROTAGONIST_DECK = swapMainDeckCard(RED_DECK, "BT1-013", "EX11-069");

// Seed 2: seat 0 (protagonist) goes first and its dealt opening hand includes
// EX11-069 alongside four other, all-distinct cards — found by exhaustively
// searching seeds for the swapped RED_DECK (mulligan.scenario.test.tsx's seed-4
// search); the distinct hand means the trashed card is unambiguous by name.
const SEED = 2;

function assertOptionalDeclinePreserved(
  opponent: Awaited<ReturnType<typeof joinHeadlessOpponent>>,
  snapshot: { handCount: number; trashIds: string[]; ownerMemory: number },
) {
  expect(opponent.room.state.players[0]!.handCount).toBe(snapshot.handCount);
  expect(opponent.room.state.players[0]!.trash.map(({ instanceId }) => instanceId)).toEqual(snapshot.trashIds);
  const ownerMemory = opponent.room.state.turnSeat === 0 ? opponent.room.state.memory : -opponent.room.state.memory;
  expect(ownerMemory).toBe(snapshot.ownerMemory);
}

scenario("card-selection", () => {
  let server: TestServer;

  beforeAll(async () => {
    server = await startTestServer();
  });

  afterEach(() => cleanup());

  afterAll(async () => {
    cleanup();
    await server.close();
    vi.unstubAllEnvs();
  });

  it("selecting a card from hand for Yuuki's cost trashes exactly that card", async () => {
    vi.stubEnv("VITE_AEGIS_API_URL", server.endpoint);
    const { GameScreen } = await import("../src/game/GameScreen");

    const joinOptions: AegisJoinOptions & { seed?: number } = {
      displayName: "Protagonist",
      deck: { mainDeck: PROTAGONIST_DECK.mainDeck, eggDeck: PROTAGONIST_DECK.eggDeck },
      seed: SEED,
    };

    render(<GameScreen joinOptions={joinOptions} identityColor="Red" startMode="casual" onExit={() => {}} />);

    await screen.findByText(/finding an opponent/i);

    const opponent = await joinHeadlessOpponent(server.endpoint, {
      displayName: "Headless Opponent",
      deck: { mainDeck: BLUE_DECK.mainDeck, eggDeck: BLUE_DECK.eggDeck },
    });
    opponent.onDecision((req) => {
      if (req.kind === "mulligan") opponent.mulligan(true);
    });
    opponent.ready();

    fireEvent.click(await screen.findByRole("button", { name: /keep hand/i }, { timeout: 10_000 }));

    await endBreedingStep();

    const yuukiImg = await screen.findByRole("img", { name: /yuuki/i }, { timeout: 10_000 });
    tap(yuukiImg);
    fireEvent.click(await screen.findByRole("button", { name: /play (digimon|tamer|option)/i }));

    // Yuuki's OnPlay is gated only by its hand-trash cost, so there is no separate
    // "use this effect?" step: the engine raises the real "selectCards" decision straight
    // away and picking no card is how it would be refused. Its candidates are all in hand,
    // so it is answered on the board — the rail's "Hand selection" eyebrow and the pickable
    // hand cards prove this is genuinely the card-selection prompt.
    await findDecisionSurface();
    const selectDialog = await vi.waitFor(
      () => {
        const dialog = screen.queryByRole("dialog") ?? screen.getByTestId("board-prompt");
        expect(dialog.getAttribute("data-prompt-surface")).toBe("left");
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(opponent.room.state.pendingDecision?.kind).toBe("selectCards");
        return dialog;
      },
      { timeout: 10_000 },
    );
    const [candidate] = decisionCandidates(selectDialog);
    const physicalInstanceId = candidate!.getAttribute("data-hand-instance-id");
    expect(physicalInstanceId).toBeTruthy();
    expect(candidate!.classList.contains("game-hand-card--pickable")).toBe(true);
    const candidateLabel = candidate!.getAttribute("aria-label") ?? "";
    // The hand labels a pickable card "Pick {name}"; the trash below lists the
    // card by its bare name, so keep both forms.
    const candidateName = candidateLabel.replace(/^Pick /, "").split(",")[0]!;
    expect(candidateName.length).toBeGreaterThan(0);

    fireEvent.click(candidate!);
    // Clicking marks it picked — the label gains ", selected" and aria-pressed flips.
    expect(candidate!.getAttribute("aria-pressed")).toBe("true");
    expect(candidate!.classList.contains("game-hand-card--picked")).toBe(true);
    const selectionDecisionId = opponent.room.state.pendingDecision?.decisionId;
    fireEvent.click(within(selectDialog).getByRole("button", { name: /confirm target|^end selection$/i }));
    await vi.waitFor(() => expect(opponent.room.state.pendingDecision?.decisionId).not.toBe(selectionDecisionId), {
      timeout: 10_000,
    });
    expect(opponent.room.state.players[0]!.trash.some((card) => card.instanceId === physicalInstanceId)).toBe(true);

    // A second copy of Yuuki's cost-bearing optional (its Start-of-Main-Phase
    // clause; see optionalDecision.scenario.test.tsx) may still be pending —
    // decline it so the scenario isolates the card-selection proof from that
    // second cascade.
    for (let round = 0; round < 3; round += 1) {
      await vi.waitFor(
        () =>
          expect(opponent.room.state.pendingDecision !== undefined || opponent.room.state.turnSeat === 1).toBe(true),
        { timeout: 10_000 },
      );
      if (opponent.room.state.pendingDecision === undefined) break;
      if (opponent.room.state.pendingDecision.kind === "orderTriggers") {
        await resolveNextTriggerThroughUi(opponent);
        continue;
      }
      const decisionId = opponent.room.state.pendingDecision.decisionId;
      const decliningOptional = opponent.room.state.pendingDecision.kind === "optional";
      const beforeDecline = decliningOptional
        ? {
            handCount: opponent.room.state.players[0]!.handCount,
            trashIds: opponent.room.state.players[0]!.trash.map(({ instanceId }) => instanceId),
            ownerMemory: opponent.room.state.turnSeat === 0 ? opponent.room.state.memory : -opponent.room.state.memory,
          }
        : undefined;
      fireEvent.click(
        await screen.findByRole(
          "button",
          { name: /no, decline|^don't use$|^no selection$|^none$/i },
          { timeout: 10_000 },
        ),
      );
      await vi.waitFor(() => expect(opponent.room.state.pendingDecision?.decisionId).not.toBe(decisionId), {
        timeout: 10_000,
      });
      if (beforeDecline) {
        assertOptionalDeclinePreserved(opponent, beforeDecline);
      }
    }
    await vi.waitFor(() => expect(screen.queryByRole("dialog") ?? screen.queryByTestId("board-prompt")).toBeNull(), {
      timeout: 10_000,
    });

    // The exact card selected through the UI — not just "some" card — is now
    // visible after opening the public trash pile, proving the chosen selection
    // (not a default or arbitrary one) was what got applied.
    fireEvent.click(await screen.findByRole("button", { name: /trash · 1/i }, { timeout: 10_000 }));
    const trashDialog = await screen.findByRole("dialog", {}, { timeout: 10_000 });
    await vi.waitFor(
      () =>
        expect(
          within(trashDialog).getAllByRole("img", { name: new RegExp(`^${candidateName}$`, "i") }).length,
        ).toBeGreaterThan(0),
      { timeout: 10_000 },
    );

    await opponent.leave();
  }, 20_000);
});
