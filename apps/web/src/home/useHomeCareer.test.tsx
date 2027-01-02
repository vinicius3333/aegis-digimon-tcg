import type { CareerProgress } from "@aegis/shared/career/CareerContracts";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { careerSummary } from "@/home/careerSummary.fixture";
import { homeCareerRecord } from "@/home/homeCareerRecord";

const loadProgress = vi.fn<() => Promise<CareerProgress>>();

vi.mock("@/career/careerApi", () => ({ careerApi: { loadProgress: () => loadProgress() } }));

const { useHomeCareer } = await import("@/home/useHomeCareer");

const accountId = "account-1";
const newPlayer: CareerProgress = { victories: null };
const pending = { progress: undefined, isPending: true };

function renderCareer(initialProps: Parameters<typeof useHomeCareer>[0] = { accountId, accountReady: true }) {
  return renderHook(useHomeCareer, { initialProps });
}

beforeEach(() => {
  localStorage.clear();
  loadProgress.mockReset();
});

afterEach(cleanup);

describe("the career entry on Home", () => {
  it.each([
    ["a player without a career", newPlayer],
    ["a player with a career and no win", { ...careerSummary, victories: [] }],
  ])("waits for the first answer about %s, then remembers it", async (_case, progress) => {
    loadProgress.mockResolvedValue(progress);
    const first = renderCareer();
    expect(first.result.current).toEqual(pending);
    await waitFor(() => expect(first.result.current.progress).toEqual(progress));
    first.unmount();

    loadProgress.mockReturnValue(new Promise(() => {}));
    expect(renderCareer({ accountId: undefined, accountReady: false }).result.current.progress).toEqual(progress);
  });

  it("welcomes a guest at once, without asking the server", () => {
    const welcome = { progress: newPlayer, isPending: false };
    const { result, rerender } = renderCareer({ accountId: undefined, accountReady: false });
    expect(result.current).toEqual(welcome);
    rerender({ accountId: undefined, accountReady: true });
    expect(result.current).toEqual(welcome);
    expect(loadProgress).not.toHaveBeenCalled();
  });

  it("keeps the welcome on a new device until the answer shows a career", async () => {
    loadProgress.mockResolvedValue(careerSummary);
    const { result, rerender } = renderCareer({ accountId: undefined, accountReady: false });
    rerender({ accountId, accountReady: true });
    expect(result.current).toEqual({ progress: newPlayer, isPending: false });
    await waitFor(() => expect(result.current.progress).toEqual(careerSummary));
  });

  it("never swaps the banner for the card during a visit", async () => {
    homeCareerRecord.save({ accountId, progress: newPlayer });
    loadProgress.mockResolvedValue(careerSummary);
    const { result } = renderCareer();
    await act(async () => {});
    expect(result.current.progress).toEqual(newPlayer);
    expect(homeCareerRecord.read()?.progress).toEqual(careerSummary);
  });

  it("updates the numbers of a known career", async () => {
    homeCareerRecord.save({ accountId, progress: careerSummary });
    loadProgress.mockResolvedValue({ ...careerSummary, packCount: 5 });
    const { result } = renderCareer();
    await waitFor(() => expect(result.current.progress).toMatchObject({ packCount: 5 }));
  });

  it("does not show one account the career of another", () => {
    homeCareerRecord.save({ accountId: "account-2", progress: careerSummary });
    loadProgress.mockReturnValue(new Promise(() => {}));
    expect(renderCareer().result.current).toEqual(pending);
  });

  it("keeps the known career when the server does not answer", async () => {
    homeCareerRecord.save({ accountId, progress: careerSummary });
    loadProgress.mockRejectedValue(new Error("offline"));
    const { result } = renderCareer();
    await act(async () => {});
    expect(result.current.progress).toEqual(careerSummary);
  });
});
