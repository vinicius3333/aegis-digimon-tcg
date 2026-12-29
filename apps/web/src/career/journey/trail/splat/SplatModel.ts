export const SplatModel = {
  PEDESTAL: { name: "PEDESTAL", value: "pedestal" },
  LAMP_POST: { name: "LAMP_POST", value: "lamp-post" },
  FLAG: { name: "FLAG", value: "flag" },
  MARKER: { name: "MARKER", value: "marker" },
  PINE_TALL: { name: "PINE_TALL", value: "pine-tall" },
  PINE_WIDE: { name: "PINE_WIDE", value: "pine-wide" },
  PINE_YOUNG: { name: "PINE_YOUNG", value: "pine-young" },
  SNOW_PINE_TALL: { name: "SNOW_PINE_TALL", value: "snow-pine-tall" },
  SNOW_PINE_YOUNG: { name: "SNOW_PINE_YOUNG", value: "snow-pine-young" },
  ACACIA_WIDE: { name: "ACACIA_WIDE", value: "acacia-wide" },
  ACACIA_YOUNG: { name: "ACACIA_YOUNG", value: "acacia-young" },
} as const;

export type SplatModel = (typeof SplatModel)[keyof typeof SplatModel]["value"];
