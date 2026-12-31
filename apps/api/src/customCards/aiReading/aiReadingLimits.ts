export const aiReadingLimits = {
  readingsPerDay: 20,
  attemptsMax: 2,
  answerTokensMax: 16_000,
  requestTimeoutMs: 45_000,
  requestRetriesMax: 1,
  closestWordingsMax: 14,
  closestExamplesMax: 8,
  exampleScriptMaxLength: 420,
  problemsMaxLength: 3_000,
} as const;
