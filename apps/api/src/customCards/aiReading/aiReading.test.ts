import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  CustomScriptSuggestion,
  SuggestCustomScriptRequest,
} from "@aegis/shared/customCards/CustomScriptSuggestionContracts";
import { aiReadingLimits } from "#api/customCards/aiReading/aiReadingLimits";
import { startClaudeServer, type ClaudeServer } from "#api/customCards/aiReading/startClaudeServer.fixture";
import {
  startCustomCardsServer,
  type CustomCardsServer,
  type CustomCardsUser,
} from "#api/customCards/startCustomCardsServer.fixture";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const SENTENCE = "[On Play] Shuffle your hand into the sun and smile.";
const DRAW_TWO = { effects: [{ trigger: "OnPlay", actions: [{ kind: "Draw", controller: "mine", amount: 2 }] }] };
const BROKEN = { effects: [{ trigger: "OnPlay", actions: [{ kind: "Smile" }] }] };

let server: CustomCardsServer;
let claude: ClaudeServer;
let author: CustomCardsUser;

async function suggest({ user = author, ...body }: SuggestCustomScriptRequest & { user?: CustomCardsUser }) {
  const { setId } = await server.createSet({ user });
  return server.read<CustomScriptSuggestion>({
    method: "POST",
    path: `/account/custom-sets/${setId}/script-suggestions`,
    user,
    body,
  });
}

async function countUsedReadings(): Promise<number | undefined> {
  const { rows } = await server.accounts.pool.query<{ reading_count: number }>(
    "SELECT reading_count FROM custom_ai_usage WHERE account_id=$1",
    [author.id],
  );
  return rows[0]?.reading_count;
}

beforeEach(async () => {
  vi.stubEnv("AEGIS_CUSTOM_CARDS", "everyone");
  claude = await startClaudeServer();
  server = await startCustomCardsServer();
  author = await server.createUser("Author");
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await server.close();
  await claude.close();
});

describe("AI reading of sentences that Aegis does not understand", () => {
  it("stays off without an API key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const suggestion = await suggest({ effectText: SENTENCE, useAi: true });
    expect(suggestion).toMatchObject({ canUseAi: false, script: null, clauses: [{ match: "none" }] });
    expect(claude.requests).toEqual([]);
  });

  it("asks only when the editor asks for it, and never for a sentence that Aegis understands", async () => {
    expect(await suggest({ effectText: SENTENCE })).toMatchObject({ canUseAi: true, script: null });
    expect(await suggest({ effectText: "[On Play] <Draw 1>", useAi: true })).toMatchObject({
      isComplete: true,
      clauses: [{ match: "exact" }],
    });
    expect(claude.requests).toEqual([]);
  });

  it("adds the reading to the script and keeps it for every author", async () => {
    claude.reply({ answer: { script: DRAW_TWO } });
    const suggestion = await suggest({ effectText: `${SENTENCE}\n[On Deletion] <Draw 1>`, useAi: true });
    expect(suggestion).toMatchObject({
      isComplete: true,
      canUseAi: false,
      clauses: [
        { text: SENTENCE, match: "ai", effectCount: 1 },
        { match: "exact", effectCount: 1 },
      ],
    });
    expect(JSON.parse(suggestion.script ?? "")).toMatchObject({
      effects: [DRAW_TWO.effects[0], { trigger: "OnDeletion" }],
    });

    const other = await server.createUser("Other");
    const known = await suggest({ user: other, effectText: SENTENCE.replaceAll(" ", "  ") });
    expect(known).toMatchObject({ isComplete: true, clauses: [{ match: "ai" }] });
    expect(claude.requests).toHaveLength(1);
    expect(await countUsedReadings()).toBe(1);
  });

  it("sends the sentence and the grammar, and nothing about the author", async () => {
    claude.reply({ answer: { script: DRAW_TWO } });
    await suggest({ inheritedEffectText: SENTENCE, useAi: true });
    const [{ model, system, messages }] = claude.requests as [(typeof claude.requests)[number]];
    expect(model).toBe("claude-sonnet-5-6");
    expect(system[0]?.text).toContain("GainMemory: ");
    expect(messages).toHaveLength(1);
    expect(messages[0]?.content).toContain(`Section: inherited\nSentence: ${SENTENCE}`);
    expect(JSON.stringify(claude.requests)).not.toContain(author.id);
  });

  it("places an inherited reading in the inherited text", async () => {
    claude.reply({ answer: { script: DRAW_TWO } });
    const { script } = await suggest({ inheritedEffectText: SENTENCE, useAi: true });
    expect(JSON.parse(script ?? "")).toMatchObject({ effects: [{ isInherited: true }] });
  });

  it("sends a refused script back once with its problems", async () => {
    claude.reply(
      { answer: { script: BROKEN } },
      { answer: `\`\`\`json\n${JSON.stringify({ script: DRAW_TWO })}\n\`\`\`` },
    );
    expect(await suggest({ effectText: SENTENCE, useAi: true })).toMatchObject({ clauses: [{ match: "ai" }] });
    expect(claude.requests[1]?.messages.map(({ role }) => role)).toEqual(["user", "assistant", "user"]);
    expect(claude.requests[1]?.messages[2]?.content).toContain("The validator rejected the script");
  });

  it.each([
    { name: "says that it cannot", replies: [{ answer: { unsupported: "no sun" } }] },
    { name: "sends two refused scripts", replies: [{ answer: { script: BROKEN } }, { answer: "I cannot" }] },
    { name: "sends an empty script", replies: [{ answer: { script: { effects: [] } } }] },
    { name: "stops early", replies: [{ stopReason: "max_tokens", answer: "{" }] },
  ])("leaves the sentence unread, and does not ask again, when the AI $name", async ({ replies }) => {
    claude.reply(...replies);
    for (let request = 0; request < 2; request += 1) {
      expect(await suggest({ effectText: SENTENCE, useAi: true })).toMatchObject({
        script: null,
        canUseAi: false,
        clauses: [{ match: "none" }],
      });
    }
    expect(claude.requests).toHaveLength(replies.length);
  });

  it("does not count a failed call and asks again later", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    claude.reply({ status: 400 });
    const effectText = `${SENTENCE}\n[When Attacking] Paint the moon green.`;
    expect(await suggest({ effectText, useAi: true })).toMatchObject({
      clauses: [{ match: "none" }, { match: "none" }],
    });
    expect(claude.requests).toHaveLength(1);
    expect(warn).toHaveBeenCalledOnce();
    expect(await countUsedReadings()).toBe(0);
    claude.reply({ answer: { script: DRAW_TWO } });
    expect(await suggest({ effectText: SENTENCE, useAi: true })).toMatchObject({ clauses: [{ match: "ai" }] });
  });

  it("stops at the daily limit and starts again the next day", async () => {
    await server.accounts.pool.query("INSERT INTO custom_ai_usage (account_id, day, reading_count) VALUES ($1,$2,$3)", [
      author.id,
      Math.floor(Date.now() / 86_400_000),
      aiReadingLimits.readingsPerDay,
    ]);
    expect(await suggest({ effectText: SENTENCE, useAi: true })).toMatchObject({ clauses: [{ match: "none" }] });
    expect(claude.requests).toEqual([]);
    vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 86_400_000 });
    claude.reply({ answer: { script: DRAW_TWO } });
    expect(await suggest({ effectText: SENTENCE, useAi: true })).toMatchObject({ clauses: [{ match: "ai" }] });
    expect(await countUsedReadings()).toBe(1);
  });

  it("pays once when two requests ask for the same sentence at the same time", async () => {
    claude.reply({ answer: { script: DRAW_TWO } }, { answer: { script: DRAW_TWO } });
    const suggestions = await Promise.all([1, 2].map(() => suggest({ effectText: SENTENCE, useAi: true })));
    expect(suggestions.map(({ clauses }) => clauses[0]?.match)).toEqual(["ai", "ai"]);
    expect(claude.requests).toHaveLength(1);
  });
});
