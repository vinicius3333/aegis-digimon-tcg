type Params = { host: Element; pixels: number };

export function toLocalPixels({ host, pixels }: Params): number {
  const { offsetWidth } = host as HTMLElement;
  const { width } = host.getBoundingClientRect();
  return offsetWidth > 0 && width > 0 ? (pixels * offsetWidth) / width : pixels;
}
