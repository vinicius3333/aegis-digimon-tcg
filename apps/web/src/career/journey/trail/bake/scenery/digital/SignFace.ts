export const SignFace = {
  LEFT: { name: "LEFT", value: "left" },
  RIGHT: { name: "RIGHT", value: "right" },
  DANGER: { name: "DANGER", value: "danger" },
  DRILL: { name: "DRILL", value: "drill" },
  EGG: { name: "EGG", value: "egg" },
} as const;

export type SignFace = (typeof SignFace)[keyof typeof SignFace]["value"];
