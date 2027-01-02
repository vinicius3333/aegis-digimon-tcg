import { careerBackDimension } from "@aegis/shared/career/careerBackDimension";

type StoneSpot = { x: number; y: number };

const mountInfinity: StoneSpot = { x: 0.33, y: 0.888 };

export const careerStoneSpots: Readonly<Record<string, StoneSpot>> = {
  arena: { x: 0.507, y: 0.49 },
  "native-forest": { x: 0.33, y: 0.893 },
  "drill-tunnel": { x: 0.285, y: 0.902 },
  "great-canyon": { x: 0.33, y: 0.897 },
  "misty-trees": { x: 0.275, y: 0.907 },
  "factorial-town": { x: 0.33, y: 0.911 },
  freezeland: { x: 0.255, y: 0.918 },
  "gear-savanna": { x: 0.33, y: 0.947 },
  "mount-infinity": mountInfinity,
  "back-dimension": { x: 0.352, y: 0.487 },
  ...Object.fromEntries(careerBackDimension.map(({ id }) => [id, mountInfinity])),
};
