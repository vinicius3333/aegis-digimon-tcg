export const FieldCardAlignment = {
  LEFT: { name: "LEFT", value: "left", share: 0, labelKey: "settings.fieldCardAlignmentLeft" },
  CENTER: { name: "CENTER", value: "center", share: 0.5, labelKey: "settings.fieldCardAlignmentCenter" },
  RIGHT: { name: "RIGHT", value: "right", share: 1, labelKey: "settings.fieldCardAlignmentRight" },
} as const;

export type FieldCardAlignment = (typeof FieldCardAlignment)[keyof typeof FieldCardAlignment]["value"];
