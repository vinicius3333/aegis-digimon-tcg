import { CityGlow } from "@/career/city/backdrop/CityGlow";
import { recolorDimensionCloud } from "@/career/journey/trail/bake/still/recolorDimensionCloud";
import type { StillLook } from "@/career/journey/trail/bake/still/StillLook";

export const stillLooks: Readonly<Record<string, StillLook>> = {
  "back-dimension": {
    regionId: "mount-infinity",
    mood: {
      skyTop: "#05020f",
      skyHorizon: "#2a0f52",
      peak: "#1a0b38",
      peakSnow: "#6a3fb0",
      cloud: "#4a1a7a",
      cloudAmount: 0.7,
      mist: "#2a0f52",
      mistStrength: 0,
      isFoggy: false,
      aurora: 0,
      data: "#ff4fd8",
      dataAmount: 0.9,
      gridAmount: 0.45,
      storm: 0,
      shade: [0.3, 0.2, 0.62],
      night: [0.4, 0.3, 0.68],
    },
    lamp: { lampLight: [0.42, 0.86, 1], lampStrength: 0.8 },
    lampGlow: CityGlow.BLUE.value,
    stopRim: "#4a2f9c",
    rim: { from: [0.86, 0.2, -0.3], color: [0.5, 0.3, 0.9] },
    recolor: recolorDimensionCloud,
  },
};
