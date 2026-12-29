import type { StillView } from "@/career/journey/trail/bake/still/StillView";

export const trailTileViews: Readonly<Record<string, StillView>> = {
  "native-forest": { eye: [0, 3.6, 4], aim: [13.3, 3, -12.3], fieldOfView: 24 },
  "drill-tunnel": { eye: [-3, 3.6, 5], aim: [9.8, 3.2, -7.5], fieldOfView: 26 },
  "great-canyon": { eye: [-1, 3.8, 2], aim: [12.9, 3.8, -12.4], fieldOfView: 26 },
  "misty-trees": { eye: [1, 3.4, 5], aim: [13.7, 4.2, -13.1], fieldOfView: 26 },
  "factorial-town": { eye: [-1, 3.8, 5], aim: [12.4, 4, -13.1], fieldOfView: 26 },
  freezeland: { eye: [0, 3.6, 4], aim: [13.6, 3.4, -13.2], fieldOfView: 26 },
  "gear-savanna": { eye: [2.2, 3.4, 2], aim: [15.4, 3.6, -14], fieldOfView: 26 },
  "mount-infinity": { eye: [0, 4.4, -4], aim: [4.5, 6.6, -26.3], fieldOfView: 24 },
};
