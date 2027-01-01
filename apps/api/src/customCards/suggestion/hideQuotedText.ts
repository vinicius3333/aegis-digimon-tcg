export function hideQuotedText(template: string): string {
  return template.replace(/"[^"]*"/g, (quoted) => "_".repeat(quoted.length));
}
