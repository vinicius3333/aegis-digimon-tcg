import { starterBoxShape } from "@/packOpening/scene/starterBoxShape";

type Params = { target: HTMLCanvasElement; print: HTMLCanvasElement };

export function drawStarterPreview({ target, print }: Params) {
  const ctx = target.getContext("2d");
  if (!ctx) {
    return;
  }
  const { width, height, depth, tabHeight, lidPrintHeight, yaw, pitch } = starterBoxShape;
  const x = Math.cos(yaw);
  const y = Math.cos(pitch);
  const slope = -Math.sin(pitch) * Math.sin(yaw);
  const side = Math.sin(yaw);
  const rise = Math.sin(pitch) * x;
  const top = tabHeight + lidPrintHeight;
  const rear = tabHeight * y - width * slope;
  const front = rear + depth * rise;

  ctx.clearRect(0, 0, target.width, target.height);
  ctx.save();
  ctx.setTransform(x, slope, 0, y, 0, rear);
  ctx.drawImage(print, 0, 0, width, tabHeight, 0, -tabHeight, width, tabHeight);
  ctx.setTransform(side, rise, 0, y, 0, rear);
  ctx.drawImage(print, width, top, depth, height, 0, 0, depth + 1, height);
  ctx.fillStyle = "#01061e4d";
  ctx.fillRect(0, 0, depth, height);
  ctx.setTransform(x, slope, side, rise, 0, rear);
  ctx.drawImage(print, 16, tabHeight, width - 32, lidPrintHeight, 0, 0, width, depth + 1);
  ctx.fillStyle = "#e7fbff1a";
  ctx.fillRect(0, 0, width, depth);
  ctx.setTransform(x, slope, 0, y, side * depth, front);
  ctx.drawImage(print, 0, top, width, height, 0, 0, width, height);
  ctx.restore();
}
