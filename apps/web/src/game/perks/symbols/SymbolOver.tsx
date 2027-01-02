import { useId, type ReactNode } from "react";

type Props = { behind: ReactNode; children: ReactNode };

export function SymbolOver({ behind, children }: Props) {
  const maskId = useId();
  return (
    <>
      <mask id={maskId} maskUnits="userSpaceOnUse" x="-8" y="-8" width="80" height="80">
        <rect className="perk-symbol__keep" x="-8" y="-8" width="80" height="80" />
        <g className="perk-symbol__gap">{children}</g>
      </mask>
      <g mask={`url(#${maskId})`}>{behind}</g>
      {children}
    </>
  );
}
