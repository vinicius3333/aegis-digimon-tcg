import type { ReplayRecord } from "#api/replays/inputs/types";

const incompleteAssemblyDecision = 147;

export function withoutIncompleteAssemblyPrompt(recorded: ReplayRecord): ReplayRecord {
  return {
    ...recorded,
    inputs: recorded.inputs.flatMap((input) => {
      if (input.kind !== "intent" || input.intent.type !== "respondDecision") return [input];
      const decision = Number(input.intent.decisionId.slice("dec-".length));
      if (decision === incompleteAssemblyDecision) return [];
      if (decision < incompleteAssemblyDecision) return [input];
      return [{ ...input, intent: { ...input.intent, decisionId: `dec-${decision - 1}` } }];
    }),
  };
}
