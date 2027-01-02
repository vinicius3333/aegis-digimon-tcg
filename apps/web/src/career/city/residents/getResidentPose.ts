const REST_SECONDS = 6;
const HOP_SECONDS = 0.45;
const HOP_HEIGHT = 0.24;
const CHEER_SECONDS = 0.95;
const CHEER_HOPS = 2;
const CHEER_HEIGHT = 0.8;
const SWAY_SECONDS = 3.6;
const SWAY = 0.03;

type Params = { time: number; phase: number; cheeredAt: number | undefined };

export function getResidentPose({ time, phase, cheeredAt }: Params): { lift: number; tilt: number } {
  const tilt = Math.sin((time / SWAY_SECONDS + phase) * Math.PI * 2) * SWAY;
  const cheer = cheeredAt === undefined ? 1 : (time - cheeredAt) / CHEER_SECONDS;
  if (cheer < 1) {
    const height = Math.abs(Math.sin(cheer * CHEER_HOPS * Math.PI)) * CHEER_HEIGHT * (1 - cheer * 0.5);
    return { lift: height, tilt: Math.sin(cheer * CHEER_HOPS * Math.PI * 2) * SWAY * 3 };
  }
  const hop = ((time + phase * REST_SECONDS) % REST_SECONDS) / HOP_SECONDS;
  return { lift: hop < 1 ? Math.sin(hop * Math.PI) * HOP_HEIGHT : 0, tilt };
}
