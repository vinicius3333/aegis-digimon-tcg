// @vitest-environment jsdom
import { cardImageUrls } from "@aegis/shared";
import type { DeckListing } from "@/game/decks";
import { afterEach, expect, it, vi } from "vitest";
import { renderDeckImage } from "./deckImageExport";

const requestedImages: string[] = [];

class LoadingImage {
  crossOrigin = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(url: string) {
    requestedImages.push(url);
    queueMicrotask(() => this.onload?.());
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  requestedImages.length = 0;
});

it("paints the alternate art chosen for each card", async () => {
  vi.stubGlobal("Image", LoadingImage);
  const context = new Proxy({ measureText: () => ({ width: 10 }) } as Record<string, unknown>, {
    get: (target, key) => (key in target ? target[key as string] : () => undefined),
    set: () => true,
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((callback) => callback(new Blob()));
  const deck: DeckListing = {
    id: "deck-1",
    name: "Alternate art deck",
    color: "Red",
    blurb: "",
    mainDeck: ["BT1-003", "BT1-003"],
    mainDeckArts: ["BT1-003_P2", "BT1-003_P2"],
    eggDeck: ["BT1-001"],
    eggDeckArts: ["BT1-001-J"],
  };

  await renderDeckImage({ deck, t: (key) => key });

  expect(requestedImages).toEqual(
    expect.arrayContaining([cardImageUrls("BT1-003", "BT1-003_P2")[0], cardImageUrls("BT1-001", "BT1-001-J")[0]]),
  );
  expect(requestedImages).not.toContain(cardImageUrls("BT1-003")[0]);
});
