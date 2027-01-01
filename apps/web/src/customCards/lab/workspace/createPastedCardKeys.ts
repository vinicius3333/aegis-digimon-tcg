export function createPastedCardKeys(): (name: string) => string {
  const nameCounts = new Map<string, number>();
  return (name) => {
    const count = (nameCounts.get(name) ?? 0) + 1;
    nameCounts.set(name, count);
    return `${count} ${name}`;
  };
}
