type Props = { x?: number; y?: number; children: string };

export function SymbolBadge({ x = 48, y = 48, children }: Props) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle data-solid r="13.5" />
      <text data-cut y="6.4" fontSize="18" textLength={children.length > 2 ? 21 : undefined}>
        {children}
      </text>
    </g>
  );
}
