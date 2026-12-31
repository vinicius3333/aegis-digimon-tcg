import { hiddenScriptKeys } from "#api/customCards/aiReading/hiddenScriptKeys";

export function formatAiScript(script: unknown): string {
  return JSON.stringify(script, (key, value: unknown) => (hiddenScriptKeys.has(key) ? undefined : value));
}
