export function readBotSearchWorkerLimit(configured: string | undefined): number | undefined {
  const limit = Number(configured);
  return Number.isSafeInteger(limit) && limit > 0 ? limit : undefined;
}
