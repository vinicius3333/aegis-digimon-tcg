import { matchMaker } from "colyseus";
import { logError } from "#api/logger";
import type { AegisRoom } from "#api/rooms/AegisRoom";

type Params = { gameId: string; roomId: string };

export async function closeExpiredTournamentRoom({ gameId, roomId }: Params): Promise<void> {
  try {
    const [listing] = await matchMaker.query({ roomId });
    if (listing) {
      await matchMaker.remoteRoomCall<AegisRoom, "closeForTournamentDeadline">(roomId, "closeForTournamentDeadline", [
        gameId,
      ]);
    }
  } catch (error) {
    logError(`[tournaments] closing expired tournament room ${roomId} failed`, error);
  }
}
