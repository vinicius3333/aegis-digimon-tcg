type Props = { x?: number; y?: number; size?: number; isOutline?: boolean };

export function SymbolHead({ x = 32, y = 32, size = 1, isOutline }: Props) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path
        data-solid={isOutline ? undefined : true}
        d="M-19-21-9-13C-3-15 3-15 9-13L19-21C22-8 21 3 16 10 11 17 5 19 0 19-5 19-11 17-16 10-21 3-22-8-19-21Z"
      />
      {isOutline ? null : <path data-cut d="M-11-3-4 1M11-3 4 1" />}
    </g>
  );
}
