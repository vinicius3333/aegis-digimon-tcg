import { expect, vi } from "vitest";
import type { HeadlessOpponent } from "./headlessOpponent";

export async function waitForActionPhase(opponent: HeadlessOpponent): Promise<void> {
  await vi.waitFor(() => expect(["Breeding", "Main"]).toContain(opponent.room.state.phase), { timeout: 10_000 });
}
