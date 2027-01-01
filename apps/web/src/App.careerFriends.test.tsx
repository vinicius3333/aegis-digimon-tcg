// @vitest-environment jsdom
import type { MatchInvite } from "@aegis/shared/social/MatchInvite";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AegisClient } from "@/App";
import type { CareerFriendGame } from "@/career/friends/CareerFriendGame";
import { I18nProvider } from "@/i18n/I18nProvider";
import { saveReconnectSession } from "@/net/reconnectSession";
import type { AegisJoinOptions } from "@/net/types";

const social = vi.hoisted(() => ({
  accept: (_invite: MatchInvite): void => {},
  invite: vi.fn<(friendId: string, roomCode: string) => void>(),
}));

vi.mock("@/social/useSocialConnection", () => ({
  useSocialConnection: ({ onAccept }: { onAccept: (invite: MatchInvite) => void }) => {
    social.accept = onAccept;
    return {
      connected: true,
      friends: [],
      invites: [],
      revision: 0,
      dismissNotice: () => {},
      invite: social.invite,
      answer: () => {},
      refresh: () => {},
    };
  },
}));

vi.mock("@/design/PixelBackdrop", () => ({ PixelBackdrop: () => null }));

vi.mock("@/career/CareerScreen", () => ({
  CareerScreen: ({ onFriendGame }: { onFriendGame: (game: CareerFriendGame) => void }) => {
    const sora = { accountId: "sora", displayName: "Sora", avatarId: null, avatarUrl: null, since: 0 };
    return (
      <>
        <button onClick={() => onFriendGame({ deckId: "deck-1", friend: sora })}>Create</button>
        <button onClick={() => onFriendGame({ deckId: "deck-1", roomCode: "ABC234" })}>Join</button>
      </>
    );
  },
}));

type GameScreenProps = {
  startMode: string;
  roomCode?: string;
  joinOptions: AegisJoinOptions;
  onPrivateRoomReady: (code: string) => void;
  onExit: () => void;
  onContinue: (result: { matchLogId?: string }) => void;
};

vi.mock("./game/GameScreen", () => ({
  GameScreen: ({ startMode, roomCode, joinOptions, onPrivateRoomReady, onExit, onContinue }: GameScreenProps) => (
    <>
      <output>{[startMode, roomCode, joinOptions.careerDeckId, joinOptions.gameMode].join(" ")}</output>
      <button onClick={() => onPrivateRoomReady("NEW234")}>Room ready</button>
      <button onClick={onExit}>Leave</button>
      <button onClick={() => onContinue({ matchLogId: "match-1" })}>Continue</button>
    </>
  ),
}));

afterEach(() => {
  cleanup();
  social.invite.mockReset();
  sessionStorage.clear();
  localStorage.clear();
});

function renderClient(path: string) {
  window.history.replaceState(null, "", path);
  render(
    <I18nProvider>
      <AegisClient
        player={{ name: "Tamer", color: "Blue", shards: 0 }}
        setPlayer={() => undefined}
        decks={[]}
        activeDeckId=""
        setActiveDeckId={() => undefined}
        saveDeck={() => undefined}
        deleteDeck={() => undefined}
        dark={false}
        setDark={() => undefined}
      />
    </I18nProvider>,
  );
}

it("opens the friends page with the code when the player accepts a Career invite", async () => {
  renderClient("/career");
  await screen.findByRole("button", { name: "Join" });
  const invite = {
    id: "1",
    senderId: "sora",
    recipientId: "tai",
    senderName: "Sora",
    roomCode: "ABC234",
    expiresAt: 0,
  };
  act(() => social.accept({ ...invite, isCareer: true }));
  expect(window.location.pathname).toBe("/career/friends/ABC234");
  expect(screen.queryByRole("status")).toBeNull();
});

it("hosts with the Career deck, invites the chosen friend, and returns to the friends page", async () => {
  renderClient("/career/friends");
  fireEvent.click(await screen.findByRole("button", { name: "Create" }));
  expect((await screen.findByText(/deck-1/)).textContent).toBe("private_host  deck-1 automatic");
  fireEvent.click(screen.getByRole("button", { name: "Room ready" }));
  expect(social.invite).toHaveBeenCalledExactlyOnceWith("sora", "NEW234");
  fireEvent.click(screen.getByRole("button", { name: "Leave" }));
  expect(window.location.pathname).toBe("/career/friends");
});

it("joins by code with the Career deck and opens the result after the match", async () => {
  renderClient("/career/friends");
  fireEvent.click(await screen.findByRole("button", { name: "Join" }));
  expect((await screen.findByText(/deck-1/)).textContent).toBe("private_guest ABC234 deck-1 automatic");
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(window.location.pathname).toBe("/career/result/match-1");
});

it.each([
  [{ deckId: "deck-1", foeId: "agumon" }, "/career/fight/agumon"],
  [{ deckId: "deck-1", isFriendGame: true }, "/career/friends"],
  [{ deckId: "deck-1", isRoguelike: true }, "/career/arena"],
])("returns to Career when the page reloads after the match %o failed", async (match, path) => {
  sessionStorage.setItem("aegis:careerMatch", JSON.stringify(match));
  renderClient("/play/game");
  await waitFor(() => expect(window.location.pathname).toBe(path));
  expect(sessionStorage.getItem("aegis:careerMatch")).toBeNull();
});

it("still hosts the friend room after the player reloads the page", async () => {
  sessionStorage.setItem("aegis:careerMatch", JSON.stringify({ deckId: "deck-1", isFriendGame: true }));
  saveReconnectSession({ roomId: "room-1", reconnectionToken: "token-1", slot: "legacy", savedAt: Date.now() });
  renderClient("/play/game");
  expect((await screen.findByText(/deck-1/)).textContent).toBe("private_host  deck-1 automatic");
});
