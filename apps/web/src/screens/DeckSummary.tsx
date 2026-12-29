import type { ReactNode } from "react";
import { Icons } from "@/design/icons";

type Props = { children: ReactNode; statistics: ReactNode };

export function DeckSummary({ children, statistics }: Props) {
  return (
    <details className="deck-summary">
      <summary>
        {children}
        <Icons.ChevronDown size={20} aria-hidden="true" />
      </summary>
      <div className="deck-summary__statistics">{statistics}</div>
    </details>
  );
}
