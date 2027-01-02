import type { ReactNode } from "react";

type Props = { x?: number; y?: number; size?: number; isSolid?: boolean; isCut?: boolean; children?: ReactNode };

export function SymbolShield({ x = 32, y = 32, size = 1, isSolid, isCut, children }: Props) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path
        data-solid={isSolid || undefined}
        data-cut={isCut || undefined}
        d="M0-27 23-19V0C23 13 13 22 0 28-13 22-23 13-23 0V-19Z"
      />
      {children}
    </g>
  );
}
