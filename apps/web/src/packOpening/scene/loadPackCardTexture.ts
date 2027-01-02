import { cardImageUrls } from "@aegis/shared/cards/images";
import type { PackCard } from "@aegis/shared/packOpening/PackCard";
import { CanvasTexture, ImageBitmapLoader, SRGBColorSpace, Texture } from "three";
import { CARD_DIMENSIONS } from "@/design/webglCard/cardDimensions";

const loader = new ImageBitmapLoader().setOptions({
  imageOrientation: "flipY",
  premultiplyAlpha: "none",
  colorSpaceConversion: "none",
});

async function loadFirstTexture(urls: readonly string[]): Promise<Texture | undefined> {
  for (const url of urls) {
    try {
      const bitmap = await loader.loadAsync(url);
      const texture = new Texture(bitmap);
      texture.flipY = false;
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 8;
      texture.needsUpdate = true;
      texture.addEventListener("dispose", () => bitmap.close());
      return texture;
    } catch {
      continue;
    }
  }
  return undefined;
}

function buildPlaceholderTexture(card: PackCard): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_DIMENSIONS.widthMillimeters * 4;
  canvas.height = CARD_DIMENSIONS.heightMillimeters * 4;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#0d2238";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#5ff0ff";
    context.lineWidth = 6;
    context.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
    context.fillStyle = "#e9fbff";
    context.textAlign = "center";
    context.font = "bold 22px sans-serif";
    context.fillText(card.nameEn, canvas.width / 2, canvas.height / 2, canvas.width - 32);
    context.font = "18px sans-serif";
    context.fillText(card.cardId, canvas.width / 2, canvas.height / 2 + 30);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export async function loadPackCardTexture(card: PackCard): Promise<Texture> {
  const urls = cardImageUrls(card.cardId, card.artId);
  return (await loadFirstTexture(card.artId ? urls.slice(0, 2) : urls)) ?? buildPlaceholderTexture(card);
}
