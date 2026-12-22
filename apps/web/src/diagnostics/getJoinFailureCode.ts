import { getConnectionErrorCode } from "@aegis/shared/protocol/getConnectionErrorCode";

type Params = { error: unknown };

export function getJoinFailureCode({ error }: Params): string {
  const refusal = error instanceof Error ? getConnectionErrorCode({ code: error.message }) : undefined;
  if (refusal) {
    return refusal;
  }
  const code = typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
  return typeof code === "number" ? String(code) : "unknown";
}
