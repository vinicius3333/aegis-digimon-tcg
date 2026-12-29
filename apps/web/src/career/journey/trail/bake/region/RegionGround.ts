export type RegionGround = {
  getHeight: (x: number, distance: number) => number;
  getTrailGap: (x: number, distance: number) => number;
  isBefore: (x: number, distance: number) => boolean;
};
