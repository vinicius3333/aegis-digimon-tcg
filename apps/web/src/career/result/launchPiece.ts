import { toLocalPixels } from "@/career/shell/toLocalPixels";

const PIECE_GAP_MS = 60;
const FLIGHT_MS = 620;
const LIFT_PIXELS = 36;

type Params = { icon: HTMLImageElement; from?: DOMRect; home: Element; index: number };

export function launchPiece({ icon, from = icon.getBoundingClientRect(), home, index }: Params): HTMLElement {
  const to = home.getBoundingClientRect();
  const host = home.closest(".aegis-dialog-layer") ?? document.querySelector(".career-shell") ?? home;
  const toLocal = (pixels: number) => `${toLocalPixels({ host, pixels })}px`;
  const across = to.left + to.width / 2 - from.left - from.width / 2;
  const down = to.top + to.height / 2 - from.top - from.height / 2;
  const piece = icon.cloneNode() as HTMLImageElement;
  piece.className = "career-flying-reward";
  piece.alt = "";
  piece.style.left = toLocal(from.left);
  piece.style.top = toLocal(from.top);
  piece.style.width = toLocal(from.width);
  piece.style.height = toLocal(from.height);
  host.append(piece);
  const flight = piece.animate?.(
    [
      { transform: "none", opacity: 1, easing: "ease-out" },
      {
        transform: `translate(${toLocal(across * 0.3)}, ${toLocal(down * 0.3 - LIFT_PIXELS)}) scale(0.9)`,
        opacity: 1,
        offset: 0.4,
        easing: "ease-in",
      },
      { transform: `translate(${toLocal(across)}, ${toLocal(down)}) scale(${to.width / from.width})`, opacity: 0.9 },
    ],
    { duration: FLIGHT_MS, delay: index * PIECE_GAP_MS, fill: "backwards" },
  );
  if (flight) {
    flight.onfinish = () => piece.remove();
  } else {
    piece.remove();
  }
  return piece;
}
