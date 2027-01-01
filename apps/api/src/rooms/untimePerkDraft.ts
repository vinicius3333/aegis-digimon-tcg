import type { DecisionRequest } from "@aegis/shared/protocol/events";

export function untimePerkDraft(request: DecisionRequest): DecisionRequest {
  const perkDraft = request.options?.perkDraft;
  return perkDraft
    ? { ...request, options: { ...request.options, perkDraft: { ...perkDraft, secondsToChoose: undefined } } }
    : request;
}
