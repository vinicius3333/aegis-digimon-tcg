import type { ClauseTemplate } from "#api/customCards/suggestion/ClauseTemplate";

export function getPronoun({ template, values: [count] }: ClauseTemplate): "it" | "they" {
  return template.startsWith("this ") || (template.startsWith("#") && count === 1) ? "it" : "they";
}
