import { ConnectionErrorCode } from "@aegis/shared/protocol/ConnectionErrorCode";
import { findActiveMatch } from "@/net/client";

export async function getAccountBusyError(): Promise<ConnectionErrorCode> {
  try {
    const match = await findActiveMatch();
    return match ? ConnectionErrorCode.ALREADY_IN_MATCH.value : ConnectionErrorCode.ALREADY_SEARCHING.value;
  } catch {
    return ConnectionErrorCode.ALREADY_IN_MATCH.value;
  }
}
