import type { ServerEvent } from "@aegis/shared/protocol/events";

type Params = {
  phase: Extract<ServerEvent, { kind: "phaseChanged" }>;
  history: readonly ServerEvent[];
};

export function countOpenedTurn({ phase, history }: Params): number {
  const earlier = history.slice(0, history.indexOf(phase));
  const lastEnded = earlier.filter((event) => event.kind === "turnEnded").at(-1);
  return lastEnded?.turnCount === phase.turnCount ? phase.turnCount + 1 : phase.turnCount;
}
