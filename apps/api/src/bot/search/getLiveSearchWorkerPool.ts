import { LiveSearchWorkerPool } from "#api/bot/search/LiveSearchWorkerPool";
import { readBotSearchWorkerLimit } from "#api/bot/search/readBotSearchWorkerLimit";

const pool = new LiveSearchWorkerPool(readBotSearchWorkerLimit(process.env.AEGIS_BOT_SEARCH_WORKERS));

export function getLiveSearchWorkerPool(): LiveSearchWorkerPool {
  return pool;
}
