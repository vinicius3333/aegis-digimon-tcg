import { useState } from "react";
import { useCardImageUrls } from "@/design/tokenArt/useCardImageUrls";

type Props = { cardId: string; className: string };

export function HomeCareerCardImage({ cardId, className }: Props) {
  const urls = useCardImageUrls({ cardId });
  const [urlIndex, setUrlIndex] = useState(0);
  const url = urls[urlIndex];
  if (!url) {
    return null;
  }
  return (
    <img
      className={className}
      src={url}
      alt=""
      width={430}
      height={601}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setUrlIndex((index) => index + 1)}
    />
  );
}
