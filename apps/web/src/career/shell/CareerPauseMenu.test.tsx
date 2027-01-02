import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CareerPauseMenu } from "@/career/shell/CareerPauseMenu";
import { CareerMusicTheme } from "@/design/CareerMusicTheme";
import { setMusicChoice, startMusic, stopMusic } from "@/design/sound";
import { I18nProvider } from "@/i18n/I18nProvider";
import type { NotificationInbox } from "@/notifications/useNotificationInbox";

function renderPause() {
  const actions = {
    onClose: vi.fn<() => void>(),
    onExit: vi.fn<() => void>(),
    load: vi.fn<() => Promise<void>>(async () => {}),
  };
  const inbox: NotificationInbox = {
    unread: 3,
    items: [],
    nextBefore: null,
    loading: false,
    failed: false,
    load: actions.load,
    loadMore: async () => {},
    markRead: async () => {},
    markAllRead: async () => {},
  };
  render(
    <I18nProvider>
      <CareerPauseMenu site={{ inbox, onOpenFeedback: () => {} }} onClose={actions.onClose} onExit={actions.onExit} />
    </I18nProvider>,
  );
  return actions;
}

afterEach(cleanup);

describe("the pause menu", () => {
  it("holds everything that belongs to the site", () => {
    const { onClose, onExit } = renderPause();
    expect(screen.getByRole("group", { name: "Sound" })).toBeTruthy();
    const music = screen.getByRole("switch", { name: "Music" });
    const isOn = music.getAttribute("aria-checked");
    fireEvent.click(music);
    expect(music.getAttribute("aria-checked")).not.toBe(isOn);
    fireEvent.click(music);
    expect(screen.getByRole("group", { name: "Time of day" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Exit" }));
    expect(onExit).toHaveBeenCalledOnce();
  });

  it("shows notifications, tracks and colors without leaving the mode", () => {
    const { load, onClose, onExit } = renderPause();
    fireEvent.click(screen.getByRole("button", { name: /^Notifications.*3/ }));
    expect(load).toHaveBeenCalledOnce();
    const back = screen.getByRole("button", { name: "Back" });
    expect(document.querySelector(".career-pause__view")!.contains(document.activeElement)).toBe(true);
    fireEvent.click(back);
    fireEvent.click(screen.getByRole("button", { name: /^Soundtrack/ }));
    expect(screen.getAllByRole("button", { current: true })).toHaveLength(1);
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Continue" })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    expect(onExit).not.toHaveBeenCalled();
  });

  it("marks the Career soundtrack until a track is picked and always credits the one playing", () => {
    setMusicChoice(undefined);
    startMusic({ theme: CareerMusicTheme.SCREENS.value });
    renderPause();
    const currentTrack = () => screen.getByRole("button", { current: true }).textContent;
    const pianoCredit = () => screen.getByRole("link", { name: "[Creative Commons] Boléro (Ravel) — YuuhiPiano" });
    fireEvent.click(screen.getByRole("button", { name: "Soundtrack Career Mode" }));
    expect(currentTrack()).toBe("Career Mode");
    expect(pianoCredit()).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cipher" }));
    expect(currentTrack()).toBe("Cipher");
    expect(pianoCredit()).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.click(screen.getByRole("button", { name: "Soundtrack Cipher" }));
    fireEvent.click(screen.getByRole("button", { name: "Career Mode" }));
    expect(currentTrack()).toBe("Career Mode");
    stopMusic();
  });

  it("moves with the arrow keys and closes with Escape", () => {
    const { onClose } = renderPause();
    const first = screen.getByRole("button", { name: "Continue" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Exit" }));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("picks day or night and marks the one in use", () => {
    renderPause();
    const day = screen.getByRole("button", { name: "Day" });
    const night = screen.getByRole("button", { name: "Night" });
    fireEvent.click(night);
    expect([day, night].map((choice) => choice.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
    fireEvent.click(day);
    expect([day, night].map((choice) => choice.getAttribute("aria-pressed"))).toEqual(["true", "false"]);
  });
});
