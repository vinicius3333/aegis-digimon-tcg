export type TrailMotion = {
  target: number;
  current: number;
  touchedAt: number;
  wake: () => void;
};
