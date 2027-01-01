export type WordingRewrite = readonly [pattern: RegExp, wording: string | ((...groups: string[]) => string)];
