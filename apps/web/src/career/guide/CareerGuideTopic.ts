export const CareerGuideTopic = {
  CAREER: { name: "CAREER", value: "career" },
  JOURNEY: { name: "JOURNEY", value: "journey" },
  RIVALS: { name: "RIVALS", value: "rivals" },
  ARENA: { name: "ARENA", value: "arena" },
  BOOSTERS: { name: "BOOSTERS", value: "boosters" },
  LAB: { name: "LAB", value: "lab" },
  MISSIONS: { name: "MISSIONS", value: "missions" },
  FRIENDS: { name: "FRIENDS", value: "friends" },
} as const;

export type CareerGuideTopic = (typeof CareerGuideTopic)[keyof typeof CareerGuideTopic]["value"];
