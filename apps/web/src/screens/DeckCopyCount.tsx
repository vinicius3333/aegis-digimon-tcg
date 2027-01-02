import { useState } from "react";

type Props = { inDeck: number; owned?: number; isFull?: boolean };

export function DeckCopyCount({ inDeck, owned, isFull }: Props) {
  const [shown, setShown] = useState({ inDeck, changes: 0 });
  if (shown.inDeck !== inDeck) {
    setShown({ inDeck, changes: shown.changes + 1 });
  }
  return (
    <span className="deck-copy-count" data-in-deck={inDeck > 0 || undefined} data-full={isFull || undefined}>
      <b key={shown.changes} data-changed={shown.changes > 0 || undefined}>
        {owned === undefined ? `×${inDeck}` : `${inDeck}/${owned}`}
      </b>
    </span>
  );
}
