import { CareerShopStarter, type CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import { useEffect, useRef } from "react";
import { drawStarterBox } from "@/career/start/drawStarterBox";
import { drawStarterPreview } from "@/career/start/drawStarterPreview";
import { starterBoxShape } from "@/packOpening/scene/starterBoxShape";
import { paletteFor } from "@/design/theme";
import { useCardImageUrls } from "@/design/tokenArt/useCardImageUrls";
import "@/career/start/starterBox.css";

type Props = { product: CareerShopStarterEntry; onReady?: (cover: HTMLCanvasElement) => void };

let template: Promise<HTMLImageElement | undefined> | undefined;

async function loadPrint(urls: readonly string[]) {
  for (const url of urls) {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = url;
    try {
      await image.decode();
      return image;
    } catch {
      continue;
    }
  }
  return undefined;
}

export function CareerStarterBox({ product, onReady }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const palette = paletteFor(getCardDefinition(product.aceCardId)?.colors);
  const urls = useCardImageUrls({ cardId: product.aceCardId });
  const color = product.value === CareerShopStarter.ST21.value ? "#075fc6" : palette.base;
  const isPrinted = product.value === CareerShopStarter.ST20.value;
  useEffect(() => {
    const target = canvas.current;
    if (!target || !window.CanvasRenderingContext2D) {
      return undefined;
    }
    let disposed = false;
    template ??= loadPrint(["/sets/starters/ST20.png"]);
    const art = isPrinted ? undefined : loadPrint(urls);
    void Promise.all([template, art]).then(([print, image]) => {
      if (!disposed) {
        const atlas = document.createElement("canvas");
        const { width, depth, height, tabHeight, lidPrintHeight } = starterBoxShape;
        atlas.width = width + depth;
        atlas.height = height + tabHeight + lidPrintHeight;
        drawStarterBox({ target: atlas, product, color: isPrinted ? "#c10a20" : color, print, image });
        drawStarterPreview({ target, print: atlas });
        onReady?.(atlas);
      }
    });
    return () => {
      disposed = true;
    };
  }, [color, product, urls, isPrinted, onReady]);
  return (
    <span className="career-starter-box" aria-hidden="true">
      <canvas ref={canvas} width={450} height={835} />
    </span>
  );
}
