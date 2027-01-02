export type RockBand = { height: number; half: number; tones: readonly [number, number] };

export type RockLook = {
  top: readonly [number, number];
  rim: number;
  side: readonly [number, number, number];
  deep: number;
  bands: readonly RockBand[];
};

export type GroundLook = {
  base: readonly [number, number];
  speck: number;
  edge: number;
  path: readonly [number, number];
  pathEdge: number;
  tuft: readonly [number, number, number];
};

export type RegionLook = { ground: GroundLook; rock: RockLook };
