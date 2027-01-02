export type OpeningMove =
  | { type: "open"; hasScene: boolean; isInstant: boolean }
  | { type: "tear" }
  | { type: "advance" }
  | { type: "finish" }
  | { type: "restart" };
