import { getCardDefinition } from "@aegis/shared/cards/registry";
import { useEffect, useState, type CSSProperties } from "react";
import { paletteFor } from "@/design/theme";
import { useCardImageUrls } from "@/design/tokenArt/useCardImageUrls";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";

type Props = { cardId: string; artId?: string; decorative?: boolean };

export function CareerCardFace({ cardId, artId, decorative = false }: Props) {
  const getCardName = useTranslatedCardName();
  const urls = useCardImageUrls({ cardId, artId });
  const [urlIndex, setUrlIndex] = useState(0);
  useEffect(() => setUrlIndex(0), [urls]);
  const name = getCardName(cardId);
  const url = urls[urlIndex];
  if (url) {
    return (
      <img
        className="career-card-face"
        src={url}
        alt={decorative ? "" : name}
        width={430}
        height={601}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setUrlIndex((index) => index + 1)}
      />
    );
  }
  const color = paletteFor(getCardDefinition(cardId)?.colors).knock;
  return (
    <span className="career-card-face career-card-face--text" style={{ "--card-color": color } as CSSProperties}>
      <span>{name}</span>
      <small>{cardId}</small>
    </span>
  );
}
