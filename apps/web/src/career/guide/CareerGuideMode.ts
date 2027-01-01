export const CareerGuideMode = {
  TOUR: { name: "TOUR", value: "tour" },
  ARENA_INTRO: { name: "ARENA_INTRO", value: "arena-intro" },
  TOPICS: { name: "TOPICS", value: "topics" },
} as const;

export type CareerGuideMode = (typeof CareerGuideMode)[keyof typeof CareerGuideMode]["value"];
