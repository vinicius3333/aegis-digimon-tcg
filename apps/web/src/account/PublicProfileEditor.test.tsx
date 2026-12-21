// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { CommunityDeck } from "@aegis/shared";
import type { CommunityPlayer } from "@aegis/shared/decks/CommunityPlayer";
import { accountApi } from "@/account/client";
import { PublicProfileEditor } from "@/account/PublicProfileEditor";
import { communityApi } from "@/community/client";
import { I18nProvider } from "@/i18n";
import { en } from "@/i18n/en";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const deck = {
  id: "deck-1",
  name: "Jesmon Blitz",
  author: { id: "account-1", displayName: "Gotsumon" },
  colors: ["Red"],
  coverCardId: null,
  likeCount: 0,
  copyCount: 0,
  likedByMe: false,
  hasGuide: false,
  legal: true,
  publishedAt: 1,
  updatedAt: 1,
};

const player: CommunityPlayer = {
  id: "account-1",
  displayName: "Gotsumon",
  avatarUrl: null,
  avatarId: null,
  memberSince: 1,
  equippedRankedTier: null,
  totals: { likes: 0, copies: 0 },
  favoriteCardId: null,
  showcaseDeck: null,
  decks: [deck],
};

function renderEditor() {
  render(
    <I18nProvider>
      <PublicProfileEditor accountId="account-1" />
    </I18nProvider>,
  );
}

describe("PublicProfileEditor", () => {
  it("saves the showcase deck and a banner card picked from that deck", async () => {
    vi.spyOn(communityApi, "player").mockResolvedValue(player);
    vi.spyOn(accountApi, "preferences").mockResolvedValue({});
    vi.spyOn(communityApi, "deck").mockResolvedValue({
      ...deck,
      status: "public",
      guide: null,
      mainDeck: ["BT1-010"],
      eggDeck: [],
      mainDeckArts: ["BT1-010"],
      eggDeckArts: [],
    } as CommunityDeck);
    const customize = vi
      .spyOn(communityApi, "customizeProfile")
      .mockImplementation(async (customization) => customization);
    renderEditor();

    fireEvent.change(await screen.findByLabelText(en["publicProfile.showcaseLabel"]), {
      target: { value: "deck-1" },
    });
    await waitFor(() => expect(customize).toHaveBeenCalledWith({ showcaseDeckId: "deck-1", favoriteCardId: null }));

    fireEvent.click(screen.getByRole("button", { name: en["publicProfile.chooseBanner"] }));
    fireEvent.click(await screen.findByRole("button", { name: /BT1-010/ }));
    await waitFor(() =>
      expect(customize).toHaveBeenLastCalledWith({ showcaseDeckId: "deck-1", favoriteCardId: "BT1-010" }),
    );
  });

  it("turns public stats on through the account preference", async () => {
    vi.spyOn(communityApi, "player").mockResolvedValue({ ...player, decks: [] });
    vi.spyOn(accountApi, "preferences").mockResolvedValue({});
    const update = vi.spyOn(accountApi, "updatePreferences").mockResolvedValue({ publicProfileStats: true });
    renderEditor();

    fireEvent.click(await screen.findByRole("switch", { name: en["publicProfile.showStats"] }));
    await waitFor(() => expect(update).toHaveBeenCalledWith({ publicProfileStats: true }));
    expect(await screen.findByRole("switch", { name: en["publicProfile.showStats"], checked: true })).toBeTruthy();
    expect(screen.getByText(en["publicProfile.noPublicDecks"])).toBeTruthy();
  });
});
