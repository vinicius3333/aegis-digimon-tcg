type Props = { turn: number };

export function SymbolSword({ turn }: Props) {
  return (
    <g transform={`translate(32 33) rotate(${turn})`}>
      <path data-solid d="M-4-31 0-38 4-31V12H-4Z" />
      <path className="perk-symbol__wall" d="M-10 14H10M0 16V30" />
    </g>
  );
}
