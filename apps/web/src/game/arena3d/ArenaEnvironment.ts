export const ArenaEnvironment = {
  HOLOGRAM: {
    name: "HOLOGRAM",
    value: "hologram",
    labelKey: "redesign.foundation.environment.hologram",
    swatch: "linear-gradient(180deg, #1a2a5c 0%, #1a2a5c 20%, #9fe9ff 20%, #9fe9ff 25%, #1a2a5c 25%, #3c7bff 100%)",
  },
  PRISM: {
    name: "PRISM",
    value: "prism",
    labelKey: "redesign.foundation.environment.prism",
    swatch: "linear-gradient(135deg, #c9b8ff 0%, #ffc9b0 55%, #8fe3d8 100%)",
  },
  GRID: {
    name: "GRID",
    value: "grid",
    labelKey: "redesign.foundation.environment.grid",
    swatch: "linear-gradient(135deg, #0b1226 0%, #1d3a7a 50%, #ff4f7b 100%)",
  },
  HALO: {
    name: "HALO",
    value: "halo",
    labelKey: "redesign.foundation.environment.halo",
    swatch:
      "linear-gradient(135deg, #1b2033 0%, #1b2033 30%, #f4c46a 30%, #f4c46a 36%, #1b2033 36%, #1b2033 46%, #f4c46a 46%, #f4c46a 50%, #1b2033 50%)",
  },
  AURORA: {
    name: "AURORA",
    value: "aurora",
    labelKey: "redesign.foundation.environment.aurora",
    swatch: "linear-gradient(135deg, #ff8fb8 0%, #9b7bff 50%, #4fd6e8 100%)",
  },
} as const;

export type ArenaEnvironment = (typeof ArenaEnvironment)[keyof typeof ArenaEnvironment]["value"];
