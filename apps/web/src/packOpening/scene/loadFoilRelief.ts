import { packWrapperSize } from "@/packOpening/scene/packWrapperSize";
import { PACK_STRIP_RATIO } from "@/packOpening/scene/packStripRatio";

const { width: WIDTH, height: HEIGHT } = packWrapperSize;
const ROWS_PER_TASK = 72;

let relief: Promise<HTMLCanvasElement> | undefined;

function createSeededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function waitForTask(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve);
  });
}

async function buildFoilRelief(): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) {
    return canvas;
  }
  const random = createSeededRandom(42);
  const image = context.createImageData(WIDTH, HEIGHT);
  for (let y = 0; y < HEIGHT; y += 1) {
    if (y % ROWS_PER_TASK === 0) {
      await waitForTask();
    }
    for (let x = 0; x < WIDTH; x += 1) {
      const sealed = y < HEIGHT * PACK_STRIP_RATIO || y > HEIGHT * 0.95;
      const edge = Math.abs(x / WIDTH - 0.5) * 2;
      let level = 128 + Math.sin(x * 0.035 + Math.sin(y * 0.012) * 2) * (5 + edge ** 4 * 18);
      level += Math.sin(y * 0.085 + x * 0.02) * edge ** 6 * 14;
      if (sealed) {
        level = 128 + Math.sin((x * Math.PI) / 3) * 55;
      }
      const value = Math.round(level + (random() - 0.5) * 2);
      const offset = (y * WIDTH + x) * 4;
      image.data[offset] = value;
      image.data[offset + 1] = value;
      image.data[offset + 2] = value;
      image.data[offset + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

export function loadFoilRelief(): Promise<HTMLCanvasElement> {
  relief ??= buildFoilRelief();
  return relief;
}
