import type { ReactNode } from "react";

type Props = { x?: number; y?: number; turn?: number; size?: number; isSolid?: boolean; children?: ReactNode };

export function SymbolCard({ x = 32, y = 32, turn = 0, size = 1, isSolid, children }: Props) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
      <rect data-solid={isSolid || undefined} x="-14" y="-20" width="28" height="40" rx="3.5" />
      {children}
    </g>
  );
}
