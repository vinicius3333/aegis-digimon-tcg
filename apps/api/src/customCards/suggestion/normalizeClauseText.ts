export function normalizeClauseText(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[〈《≪]/g, "<")
    .replace(/[〉》≫]/g, ">")
    .replace(/[【〔]/g, "[")
    .replace(/[】〕]/g, "]")
    .replace(/[‘’`´]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[‐‑‒–—−]/g, "-")
    .replace(/[•●･]/g, "・")
    .replace(/(?<=^|[\s:.>])· ?/g, "・")
    .replace(/security a\./gi, "Security Attack")
    .replace(/(?<=\]) ?xD7 ?/g, " x ")
    .replace(/\[;|\}/g, (typo) => (typo === "}" ? "" : "["))
    .replace(/\s+/g, " ")
    .replace(/\blv\.? ?(?=\d)/gi, "Lv.")
    .replace(/\bw\/ (?=\[)/gi, "w/")
    .replace(/ ?[.:] ?cost ?:? ?(?=\d)/gi, ": Cost ")
    .trim()
    .replace(
      /^(?:use req\. ?<(.+)>|<use req\. ?«(.+)»>)$/i,
      (_text, printed?: string, quoted?: string) => `<Use Req. (${printed ?? quoted})>`,
    );
}
