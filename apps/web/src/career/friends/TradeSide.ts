export const TradeSide = {
  GIVES: { name: "GIVES", value: "gives", labelKey: "careerFriends.trade.give" },
  RECEIVES: { name: "RECEIVES", value: "receives", labelKey: "careerFriends.trade.receive" },
} as const;

export type TradeSide = (typeof TradeSide)[keyof typeof TradeSide]["value"];
