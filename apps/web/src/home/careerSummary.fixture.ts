import type { CareerSummary } from "@aegis/shared/career/CareerContracts";

export const careerSummary: CareerSummary = {
  victories: ["agumon"],
  starter: "agumon",
  bits: 1250,
  data: 40,
  packCount: 3,
  missions: [
    { mission: "first-win", progress: 1, paid: true },
    { mission: "three-fights", progress: 2, paid: false },
    { mission: "goal", progress: 0, paid: false },
  ],
};
