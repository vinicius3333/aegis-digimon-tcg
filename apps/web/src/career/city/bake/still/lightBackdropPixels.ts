import type { CityBackdropGrade } from "@/career/city/bake/still/CityBackdropGrade";

const SUN_FALL = { x: 0.7, y: 0.5 } as const;
const PIVOT = 112;

type Params = { pixels: Uint8ClampedArray; width: number; grade: CityBackdropGrade };

export function lightBackdropPixels({ pixels, width, grade: { sun, shade, saturation, contrast } }: Params): void {
  const height = pixels.length / 4 / width;
  for (let index = 0; index < pixels.length; index += 4) {
    const across = ((index / 4) % width) / width;
    const down = Math.floor(index / 4 / width) / height;
    const away = Math.min(1, across * SUN_FALL.x + down * SUN_FALL.y);
    const light = pixels[index]! * 0.3 + pixels[index + 1]! * 0.59 + pixels[index + 2]! * 0.11;
    for (let channel = 0; channel < 3; channel += 1) {
      const vivid = light + (pixels[index + channel]! - light) * saturation;
      const gain = sun[channel]! + (shade[channel]! - sun[channel]!) * away;
      pixels[index + channel] = (PIVOT + (vivid - PIVOT) * contrast) * gain;
    }
  }
}
