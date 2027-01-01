import type { CSSProperties } from "react";

export function getStageDelay(delay: number): CSSProperties {
  return { "--stage-delay": `${delay}ms` } as CSSProperties;
}
