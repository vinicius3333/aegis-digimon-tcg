import { CanvasTexture, SRGBColorSpace, type Texture } from "three";
import { packWrapperSize } from "@/packOpening/scene/packWrapperSize";

type FrontParams = {
  cover: HTMLImageElement | undefined;
  setId: string;
};

type Params = FrontParams & { relief: HTMLCanvasElement };

export interface PackWrapperTextures {
  art: Texture;
  relief: Texture;
}

const { width: WIDTH, height: HEIGHT } = packWrapperSize;

function drawFallbackArt(context: CanvasRenderingContext2D, setId: string) {
  const gradient = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, "#0b2e55");
  gradient.addColorStop(1, "#06111f");
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.fillStyle = "#e9fbff";
  context.font = "bold 54px sans-serif";
  context.textAlign = "center";
  context.fillText(setId, WIDTH / 2, HEIGHT / 2);
}

function drawFront({ cover, setId }: FrontParams): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) {
    return canvas;
  }
  if (cover) {
    context.drawImage(cover, 0, 0, WIDTH, HEIGHT);
  } else {
    drawFallbackArt(context, setId);
  }
  return canvas;
}

export function buildPackWrapperTextures({ cover, setId, relief }: Params): PackWrapperTextures {
  const art = new CanvasTexture(drawFront({ cover, setId }));
  art.colorSpace = SRGBColorSpace;
  art.anisotropy = 8;
  const reliefTexture = new CanvasTexture(relief);
  reliefTexture.anisotropy = 8;
  return { art, relief: reliefTexture };
}
