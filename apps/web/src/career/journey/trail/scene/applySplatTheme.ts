import type { RawShaderMaterial } from "three";
import type { TrailMood } from "@/career/journey/trail/TrailMood";
import type { SplatLampLook } from "@/career/journey/trail/scene/SplatLampLook";

type Params = { material: RawShaderMaterial; theme: SplatLampLook; mood: TrailMood };

export function applySplatTheme({ material: { uniforms }, theme, mood }: Params): void {
  uniforms.shade!.value.set(...mood.shade);
  uniforms.night!.value.set(...mood.night);
  uniforms.lampLight!.value.set(...theme.lampLight);
  uniforms.lampStrength!.value = theme.lampStrength;
}
