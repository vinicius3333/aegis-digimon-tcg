type Params = { element: HTMLElement; transform: string; opacity: string; order: string };

export function applyOverlayStyle({ element, transform, opacity, order }: Params) {
  if (element.style.transform !== transform) {
    element.style.transform = transform;
  }
  if (element.style.opacity !== opacity) {
    element.style.opacity = opacity;
  }
  if (element.style.zIndex !== order) {
    element.style.zIndex = order;
  }
}
