import type { CareerChallengeProgress } from "@aegis/shared/career/CareerChallengeProgress";
import type { CareerProfile, CareerState } from "@aegis/shared/career/CareerContracts";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { careerApi } from "@/career/careerApi";
import { CareerMissionStrip } from "@/career/home/CareerMissionStrip";
import { CareerMissionBoard } from "@/career/shell/CareerMissionBoard";
import type { ShowCareerNotice } from "@/career/shell/ShowCareerNotice";
import { I18nProvider } from "@/i18n/I18nProvider";

const challenges: CareerChallengeProgress[] = [
  { challenge: "stars", amount: 16, claimed: 1 },
  { challenge: "collection", amount: 1500, claimed: 4 },
  { challenge: "player-wins", amount: 0, claimed: 0 },
];

const profile: CareerProfile = {
  starters: ["agumon"],
  bits: 0,
  data: 0,
  victories: ["agumon", "palmon"],
  goals: [],
  collection: { cards: {}, packs: {}, decks: [] },
  missions: [
    { mission: "first-win", progress: 1, paid: true },
    { mission: "quick-win", progress: 0, paid: false },
    { mission: "four-rivals", progress: 2, paid: false },
  ],
  choice: null,
  lastReward: null,
  lastMatch: null,
  arenaWins: 0,
  roguelike: null,
  challenges,
};

type RenderParams = { saved?: CareerProfile; busy?: boolean };

function renderBoard({ saved = profile, busy = false }: RenderParams = {}) {
  const claimChallenge = vi.spyOn(careerApi, "claimChallenge").mockResolvedValue({} as CareerState);
  const onNotice = vi.fn<ShowCareerNotice>();
  render(
    <I18nProvider>
      <CareerMissionBoard
        profile={saved}
        busy={busy}
        run={(action) => action()}
        onNotice={onNotice}
        onClose={() => {}}
      />
    </I18nProvider>,
  );
  const [stars, collection, playerWins] = within(screen.getByRole("list", { name: "Challenges" })).getAllByRole(
    "listitem",
  );
  return { claimChallenge, onNotice, stars: stars!, collection: collection!, playerWins: playerWins! };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the challenges on the mission board", () => {
  it("claims the tier the player reached and says what it paid", async () => {
    const { claimChallenge, onNotice, stars } = renderBoard();
    const bar = within(stars).getByRole("progressbar", { name: "Bonus goals: 15/15" });
    expect(bar.getAttribute("aria-valuenow")).toBe("15");
    fireEvent.click(screen.getByRole("button", { name: "Claim: Bonus goals" }));
    expect(claimChallenge).toHaveBeenCalledExactlyOnceWith("stars", 1);
    await waitFor(() => expect(onNotice).toHaveBeenCalledExactlyOnceWith("Received: 1,000 Bits + 1 booster"));
    expect(document.activeElement).toBe(stars);
  });

  it("offers no claim before the goal is reached", () => {
    const { playerWins } = renderBoard();
    expect(within(playerWins).getByRole("progressbar", { name: "Wins against players: 0/1" })).toBeTruthy();
    expect(within(playerWins).getByText("+500 Bits")).toBeTruthy();
    expect(within(playerWins).queryByRole("button")).toBeNull();
  });

  it("blocks the claim while another action runs", () => {
    const { claimChallenge } = renderBoard({ busy: true });
    const claim = screen.getByRole<HTMLButtonElement>("button", { name: "Claim: Bonus goals" });
    expect(claim.disabled).toBe(true);
    fireEvent.click(claim);
    expect(claimChallenge).not.toHaveBeenCalled();
  });

  it("marks a challenge as done once every tier is claimed", () => {
    const { collection } = renderBoard();
    expect(within(collection).getByText("Done")).toBeTruthy();
    expect(within(collection).queryByRole("progressbar")).toBeNull();
    expect(within(collection).queryByRole("button")).toBeNull();
  });

  it("opens with the challenges alone before the daily missions unlock", () => {
    renderBoard({ saved: { ...profile, victories: [] } });
    expect(screen.getByRole("dialog", { name: "Challenges" })).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Daily missions" })).toBeNull();
    expect(screen.getByText("Missions: beat Palmon (1-2) or win 2 more in the Arena")).toBeTruthy();
  });
});

describe("the daily missions on the board", () => {
  it("lists only the missions the server chose for today, each with its own prize", () => {
    renderBoard();
    const missions = within(screen.getByRole("list", { name: "Daily missions" })).getAllByRole("listitem");
    expect(missions).toHaveLength(3);
    const [first, quick, rivals] = missions.map((mission) => within(mission));
    expect(first!.getByText("Done")).toBeTruthy();
    expect(quick!.getByText("Win 1 fight by turn 12")).toBeTruthy();
    expect(quick!.getByText("+300 Bits")).toBeTruthy();
    expect(rivals!.getByText("+500 Bits")).toBeTruthy();
    expect(rivals!.getByRole("progressbar", { name: "2/4" })).toBeTruthy();
  });
});

describe("the strip that opens the board", () => {
  const renderStrip = (saved: CareerProfile) =>
    render(
      <I18nProvider>
        <CareerMissionStrip profile={saved} onClick={() => {}} />
      </I18nProvider>,
    );

  it("says when a challenge can be claimed", () => {
    renderStrip(profile);
    expect(screen.getByRole("button", { name: "Missions: 1/3. Reward to claim" })).toBeTruthy();
  });

  it("stays quiet otherwise, and names the challenges before the missions unlock", () => {
    renderStrip({ ...profile, victories: [], challenges: challenges.slice(1) });
    expect(screen.getByRole("button", { name: "Challenges" }).dataset.ready).toBeUndefined();
  });
});
