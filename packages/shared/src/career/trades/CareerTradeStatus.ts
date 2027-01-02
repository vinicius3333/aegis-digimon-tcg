export const CareerTradeStatus = {
  OPEN: { name: "OPEN", value: "open" },
  ACCEPTED: { name: "ACCEPTED", value: "accepted" },
  DECLINED: { name: "DECLINED", value: "declined" },
  CANCELLED: { name: "CANCELLED", value: "cancelled" },
} as const;

export type CareerTradeStatus = (typeof CareerTradeStatus)[keyof typeof CareerTradeStatus]["value"];
