import type { CustomScriptSuggestion } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { CustomClauseMatch } from "@aegis/shared/customCards/CustomClauseMatch";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSuggestion } from "@/customCards/editor/testkit/createSuggestion";
import { openCardEditor } from "@/customCards/editor/testkit/openCardEditor";
import { stubCardEditorBrowser } from "@/customCards/editor/testkit/stubCardEditorBrowser";
import { suggestPrintedLines } from "@/customCards/editor/testkit/suggestPrintedLines";
import { createOwnSet } from "@/customCards/lab/testkit/createOwnSet";

const SENTENCE = "[On Play] Draw 1.";
const NOT_UNDERSTOOD = "No effect yet";
const READING = "Aegis is trying to read this with AI…";
const READ_BY_AI = "Read by AI: check every detail";

const unread = createSuggestion({
  clause: { text: SENTENCE, match: CustomClauseMatch.NONE.value, cardIds: [], similar: [] },
});
const { script } = suggestPrintedLines({ effectText: SENTENCE });
const readByAi = createSuggestion({
  script,
  clause: { text: SENTENCE, match: CustomClauseMatch.AI.value, cardIds: [], similar: [] },
});

type Answers = { first: CustomScriptSuggestion; ai: CustomScriptSuggestion | Response };

async function openEffects({ first, ai }: Answers) {
  const aiRequests: unknown[] = [];
  const editor = openCardEditor({
    set: createOwnSet(),
    cardNumber: 1,
    suggest: (request) => {
      if (!("useAi" in request)) {
        return first;
      }
      aiRequests.push(request);
      return ai;
    },
  });
  await screen.findByLabelText("Card name");
  const steps = within(screen.getByRole("navigation", { name: "Card steps" }));
  fireEvent.click(steps.getByRole("button", { name: /Effects/ }));
  return { ...editor, aiRequests };
}

const getConfirm = () => screen.getByRole<HTMLButtonElement>("button", { name: "Confirm effects" });

beforeEach(stubCardEditorBrowser);

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  Reflect.deleteProperty(document, "fonts");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("sentences that AI reads", () => {
  it("asks AI by itself and still needs the author's confirmation", async () => {
    const { aiRequests, savedCards } = await openEffects({ first: { ...unread, canUseAi: true }, ai: readByAi });
    expect(await screen.findByText(READ_BY_AI)).toBeTruthy();
    expect(aiRequests).toEqual([expect.objectContaining({ effectText: SENTENCE, useAi: true })]);
    expect(savedCards).toEqual([]);
    await waitFor(() => expect(getConfirm().disabled).toBe(false));
    fireEvent.click(getConfirm());
    fireEvent.click(screen.getByRole("button", { name: "Save card" }));
    await waitFor(() => expect(savedCards).toHaveLength(1));
    expect(JSON.parse(savedCards[0]!.script!)).toEqual(JSON.parse(script));
  });

  it("shows that AI is reading while the other choices stay open", async () => {
    let answerAi = (_: CustomScriptSuggestion) => {};
    const pending = new Promise<CustomScriptSuggestion>((resolve) => {
      answerAi = resolve;
    });
    await openEffects({ first: { ...unread, canUseAi: true }, ai: pending as unknown as CustomScriptSuggestion });
    expect(await screen.findByText(READING)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Printed only: never runs" })).toBeTruthy();
    answerAi(readByAi);
    expect(await screen.findByText(READ_BY_AI)).toBeTruthy();
    expect(screen.queryByText(READING)).toBeNull();
  });

  it.each([
    { name: "cannot read the sentence", ai: unread },
    { name: "fails", ai: new Response("{}", { status: 500 }) },
  ])("leaves the sentence to the author when AI $name", async ({ ai }) => {
    const { aiRequests } = await openEffects({ first: { ...unread, canUseAi: true }, ai });
    await waitFor(() => expect(aiRequests).toHaveLength(1));
    await waitFor(() => expect(screen.queryByText(READING)).toBeNull());
    expect(screen.getByText(NOT_UNDERSTOOD)).toBeTruthy();
    expect(aiRequests).toHaveLength(1);
  });

  it("does not ask AI when the server has none or Aegis understands every sentence", async () => {
    const withoutAi = await openEffects({ first: unread, ai: readByAi });
    expect(await screen.findByText(NOT_UNDERSTOOD)).toBeTruthy();
    cleanup();
    const understood = await openEffects({
      first: { ...suggestPrintedLines({ effectText: SENTENCE }), canUseAi: true },
      ai: readByAi,
    });
    await waitFor(() => expect(getConfirm().disabled).toBe(false));
    expect([...withoutAi.aiRequests, ...understood.aiRequests]).toEqual([]);
  });
});
