import Anthropic from "@anthropic-ai/sdk";
import { validateCustomScriptText } from "@aegis/shared/customCards/script/validateCustomScriptText";
import type { AccountStore } from "#api/accounts/AccountStore";
import { AiReadingStore, type AiReading } from "#api/customCards/aiReading/AiReadingStore";
import type { AiSentence } from "#api/customCards/aiReading/AiSentence";
import { askClaudeForScript } from "#api/customCards/aiReading/askClaudeForScript";
import type { AiInstructions } from "#api/customCards/aiReading/createAiInstructions";
import { getAiInstructions } from "#api/customCards/aiReading/getAiInstructions";
import { getAiReadingKey } from "#api/customCards/aiReading/getAiReadingKey";
import { getAnthropicApiKey } from "#api/customCards/aiReading/getAnthropicApiKey";
import type { ReadWithAi } from "#api/customCards/aiReading/ReadWithAi";
import { getSuggestionIndex } from "#api/customCards/suggestion/getSuggestionIndex";

type Params = { accounts: AccountStore; accountId: string; mayAsk: boolean };
type AskParams = {
  store: AiReadingStore;
  accountId: string;
  key: string;
  apiKey: string;
  instructions: AiInstructions;
  sentence: AiSentence;
};

const pendingReadings = new Map<string, Promise<AiReading | undefined>>();

export function createAiReader({ accounts, accountId, mayAsk }: Params): ReadWithAi | undefined {
  const apiKey = getAnthropicApiKey();
  if (apiKey === undefined) {
    return undefined;
  }
  const store = new AiReadingStore(accounts);
  let canAsk = mayAsk;
  return async (sentence) => {
    const instructions = await getAiInstructions();
    const key = getAiReadingKey({ ...sentence, rules: instructions.rules });
    let reading = await store.find(key);
    if (reading === undefined && canAsk) {
      reading = await askOnce({ store, accountId, key, apiKey, instructions, sentence });
      canAsk = reading !== undefined;
    }
    const validation = reading?.script ? validateCustomScriptText(reading.script) : undefined;
    return validation?.isValid ? validation.script : undefined;
  };
}

function askOnce(params: AskParams): Promise<AiReading | undefined> {
  const { key } = params;
  const pending = pendingReadings.get(key) ?? askWithinLimit(params).finally(() => pendingReadings.delete(key));
  pendingReadings.set(key, pending);
  return pending;
}

async function askWithinLimit({ store, accountId, key, ...question }: AskParams): Promise<AiReading | undefined> {
  const used = await store.useDailyReading(accountId);
  if (used === undefined) {
    return undefined;
  }
  try {
    const script = await askClaudeForScript({ ...question, index: await getSuggestionIndex() });
    await store.save({ key, script });
    return { script };
  } catch (error) {
    if (!(error instanceof Anthropic.APIError)) {
      throw error;
    }
    console.warn("[custom cards] AI reading failed:", error.message);
    await store.returnDailyReading(used);
    return undefined;
  }
}
