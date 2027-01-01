import { CustomClauseMatch } from "@aegis/shared/customCards/CustomClauseMatch";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSuggestion } from "@/customCards/editor/testkit/createSuggestion";
import { openCardEditor } from "@/customCards/editor/testkit/openCardEditor";
import { stubCardEditorBrowser } from "@/customCards/editor/testkit/stubCardEditorBrowser";
import { createOwnSet } from "@/customCards/lab/testkit/createOwnSet";

const SENTENCE = "[On Play] Draw 1.";

const clickButton = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

async function openUnreadSentence() {
  const editor = openCardEditor({
    set: createOwnSet(),
    cardNumber: 1,
    suggest: () =>
      createSuggestion({ clause: { text: SENTENCE, match: CustomClauseMatch.NONE.value, cardIds: [], similar: [] } }),
  });
  await screen.findByLabelText("Card name");
  const steps = within(screen.getByRole("navigation", { name: "Card steps" }));
  fireEvent.click(steps.getByRole("button", { name: /Effects/ }));
  await screen.findByText("Aegis does not understand this sentence");
  clickButton("Copy from an official card");
  return { ...editor, dialog: within(await screen.findByRole("dialog", {}, { timeout: 4_000 })) };
}

function selectCard({ dialog, cardId }: { dialog: ReturnType<typeof within>; cardId: string }) {
  fireEvent.change(dialog.getByRole("searchbox"), { target: { value: cardId } });
  fireEvent.click(dialog.getByRole("button", { name: new RegExp(cardId) }));
}

beforeEach(stubCardEditorBrowser);

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  Reflect.deleteProperty(document, "fonts");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("copying one effect of an official card into a sentence", () => {
  it("picks the effect with the printed timing and keeps the sentence", async () => {
    const { dialog, savedCards } = await openUnreadSentence();
    selectCard({ dialog, cardId: "BT23-081" });
    const choices = dialog.getAllByRole<HTMLInputElement>("checkbox");
    expect(choices.map(({ checked }) => checked)).toEqual([false, true, false]);
    fireEvent.click(dialog.getByRole("button", { name: "Copy this effect" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("Press an underlined word to change it.")).toBeTruthy();
    clickButton("Confirm effects");
    clickButton("Save card");
    await waitFor(() => expect(savedCards).toHaveLength(1));
    expect(savedCards[0]?.facts.effectText).toBe(SENTENCE);
    expect(JSON.parse(savedCards[0]?.script ?? "").effects).toMatchObject([
      { trigger: "OnPlay", description: SENTENCE, actions: [{ kind: "PlayWithoutCost" }] },
    ]);
  });

  it("copies only the timing that the sentence prints", async () => {
    const { dialog, savedCards } = await openUnreadSentence();
    selectCard({ dialog, cardId: "EX13-044" });
    fireEvent.click(dialog.getByRole("button", { name: "Copy this effect" }));
    clickButton("Confirm effects");
    clickButton("Save card");
    await waitFor(() => expect(savedCards).toHaveLength(1));
    expect(JSON.parse(savedCards[0]?.script ?? "").effects.map(({ trigger }: { trigger: string }) => trigger)).toEqual([
      "OnPlay",
    ]);
  });

  it("copies nothing until the author picks an effect", async () => {
    const { dialog } = await openUnreadSentence();
    selectCard({ dialog, cardId: "BT23-081" });
    fireEvent.click(dialog.getByRole("checkbox", { checked: true }));
    expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Copy this effect" }).disabled).toBe(true);
  });
});
