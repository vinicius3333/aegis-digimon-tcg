export type OpeningMove =
  | { type: "open"; count: number; hasScene: boolean; isInstant: boolean }
  | { type: "tear" }
  | { type: "advance" }
  | { type: "finish" }
  | { type: "continue" };
