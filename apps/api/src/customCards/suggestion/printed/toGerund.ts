export function toGerund(verb: string): string {
  const lower = verb.toLowerCase();
  return `${lower.endsWith("e") ? lower.slice(0, -1) : lower}ing`;
}
