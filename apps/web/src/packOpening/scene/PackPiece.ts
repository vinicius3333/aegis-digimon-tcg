export const PackPiece = {
  STRIP: { name: "STRIP", value: "strip", rows: 8 },
  BODY: { name: "BODY", value: "body", rows: 40 },
} as const;

export type PackPiece = (typeof PackPiece)[keyof typeof PackPiece]["value"];
