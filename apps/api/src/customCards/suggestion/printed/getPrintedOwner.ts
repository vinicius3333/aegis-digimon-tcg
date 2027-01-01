export function getPrintedOwner(owner: string | undefined): "any" | "mine" | "opponent" {
  if (owner === undefined) {
    return "any";
  }
  return /opponent|their/.test(owner) ? "opponent" : "mine";
}
