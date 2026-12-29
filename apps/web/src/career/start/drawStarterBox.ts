import { CareerShopStarter, type CareerShopStarterEntry } from "@aegis/shared/career/CareerShopStarter";
import { starterBoxShape } from "@/packOpening/scene/starterBoxShape";

type Params = {
  target: HTMLCanvasElement;
  product: CareerShopStarterEntry;
  color: string;
  print?: HTMLImageElement;
  image?: HTMLImageElement;
};

export function drawStarterBox({ target, product, color, print, image }: Params) {
  const ctx = target.getContext("2d");
  if (!ctx) {
    return;
  }
  ctx.clearRect(0, 0, target.width, target.height);
  drawSpine({ ctx, product, color });
  if (print && product.value === CareerShopStarter.ST20.value) {
    ctx.drawImage(print, 17, 0, 206, 405, 0, 0, 412, 810);
    return;
  }

  ctx.save();
  const satin = ctx.createLinearGradient(0, 0, 412, 0);
  satin.addColorStop(0, "#070d22");
  satin.addColorStop(0.54, color);
  satin.addColorStop(1, "#030c21");
  ctx.fillStyle = satin;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(396, 0);
  ctx.lineTo(396, 100);
  ctx.lineTo(412, 148);
  ctx.lineTo(412, 810);
  ctx.lineTo(0, 810);
  ctx.lineTo(0, 148);
  ctx.lineTo(16, 100);
  ctx.closePath();
  ctx.moveTo(224, 54);
  ctx.arc(206, 54, 18, 0, 2 * Math.PI);
  ctx.clip("evenodd");
  ctx.fillRect(0, 0, 412, 810);
  ctx.fillStyle = "#02082175";
  ctx.fillRect(0, 100, 412, 48);
  ctx.fillRect(0, 148, 412, 662);
  ctx.fillStyle = "#ffffff80";
  ctx.fillRect(0, 99, 412, 2);
  ctx.fillRect(0, 146, 412, 2);
  ctx.fillStyle = "#075291";
  ctx.fillRect(34, 32, 109, 44);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 25px sans-serif";
  ctx.fillText(`ST-${product.productId.slice(2)}`, 88, 62);
  ctx.font = "italic 900 24px sans-serif";
  ctx.fillText("STARTER DECK", 206, 133);
  ctx.save();
  ctx.transform(1, 0, -0.34, 1, 0, 0);
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = 0.24 + i * 0.18;
    ctx.fillRect(294 + i * 20, 32, 12, 44);
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(40, 171);
  ctx.lineTo(372, 171);
  ctx.lineTo(397, 196);
  ctx.lineTo(397, 604);
  ctx.lineTo(372, 629);
  ctx.lineTo(40, 629);
  ctx.lineTo(15, 604);
  ctx.lineTo(15, 196);
  ctx.closePath();
  ctx.strokeStyle = "#d1eaff";
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.clip();
  if (image) {
    const size = image.naturalHeight * 0.48;
    const width = (size * 382) / 458;
    ctx.drawImage(image, (image.naturalWidth - width) / 2, image.naturalHeight * 0.13, width, size, 15, 171, 382, 458);
  }
  const shine = ctx.createLinearGradient(0, 170, 350, 580);
  shine.addColorStop(0, "#ffffff45");
  shine.addColorStop(0.4, "#ffffff00");
  shine.addColorStop(0.41, "#ffffff29");
  shine.addColorStop(0.62, "#ffffff00");
  shine.addColorStop(1, "#000d36ad");
  ctx.fillStyle = shine;
  ctx.fillRect(0, 150, 412, 500);
  ctx.restore();
  if (print) {
    ctx.save();
    ctx.translate(56, 564);
    ctx.beginPath();
    ctx.moveTo(26, 9);
    ctx.lineTo(297, 9);
    ctx.lineTo(272, 57);
    ctx.lineTo(251, 57);
    ctx.lineTo(235, 76);
    ctx.lineTo(54, 76);
    ctx.lineTo(50, 58);
    ctx.lineTo(2, 58);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(print, 42, 284, 150, 41, 0, 0, 300, 82);
    ctx.restore();
  }
  ctx.translate(206, 0);
  ctx.transform(1, 0, -0.17, 1, 118, 0);
  ctx.shadowColor = "#00051c";
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#080e29";
  ctx.lineWidth = 9;
  ctx.font = "900 41px sans-serif";
  ctx.strokeText("STARTER DECK", 0, 697, 364);
  ctx.fillText("STARTER DECK", 0, 697, 364);
  ctx.font = "900 49px sans-serif";
  const title = product.deckName.toUpperCase();
  const lines = title.length > 18 ? splitTitle(title) : [title];
  for (const [index, line] of lines.entries()) {
    const y = 747 + index * 45;
    ctx.strokeText(line, 0, y, 364);
    ctx.fillText(line, 0, y, 364);
  }
  ctx.restore();
}

function splitTitle(title: string): string[] {
  const spaces = [...title.matchAll(/ /g)].map(({ index }) => index);
  const middle = title.length / 2;
  const split = spaces.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
  return split ? [title.slice(0, split), title.slice(split + 1)] : [title];
}

type SpineParams = Pick<Params, "product" | "color"> & { ctx: CanvasRenderingContext2D };

function drawSpine({ ctx, product, color }: SpineParams) {
  const { width, height, depth, tabHeight, lidPrintHeight } = starterBoxShape;
  ctx.save();
  ctx.translate(width, tabHeight + lidPrintHeight);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, depth, height);
  const gloss = ctx.createLinearGradient(0, 0, depth, 0);
  gloss.addColorStop(0, "#090214b0");
  gloss.addColorStop(0.36, "#09021435");
  gloss.addColorStop(0.9, "#09021482");
  gloss.addColorStop(1, "#ffffff52");
  ctx.fillStyle = gloss;
  ctx.fillRect(0, 0, depth, height);
  ctx.fillStyle = "#061530aa";
  ctx.fillRect(0, 0, depth, 79);
  ctx.fillRect(0, height - 70, depth, 70);
  ctx.fillStyle = "#e9faff";
  ctx.textAlign = "center";
  ctx.font = "900 40px sans-serif";
  ctx.fillText(`ST-${product.productId.slice(2)}`, depth / 2, 54);
  ctx.fillStyle = "#ffffff70";
  ctx.fillRect(0, 79, depth, 2);
  ctx.fillRect(0, height - 72, depth, 2);
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(26 + i * 23, height - 50, 13, 30);
  }
  ctx.translate(depth / 2, height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "#01051f";
  ctx.shadowBlur = 5;
  ctx.font = "italic 900 37px sans-serif";
  ctx.fillText("STARTER DECK", 0, -10, 445);
  ctx.font = "italic 900 50px sans-serif";
  ctx.fillText(product.deckName.toUpperCase(), 0, 42, 450);
  ctx.restore();
}
