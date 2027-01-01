import type { Filter } from "@aegis/shared/effects/ir/filters/filter";

type Color = NonNullable<Filter["colors"]>[number];

export function getColor(printed: string): Color {
  const color = printed.trim();
  return `${color.charAt(0).toUpperCase()}${color.slice(1)}` as Color;
}
