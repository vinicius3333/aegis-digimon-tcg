import { communityCardColors } from "#shared/customCards/import/communityCardColors";

type HeaderValues = Record<string, string | undefined>;

const emojiByColorLabel = new Map([
  ...communityCardColors.map(([emoji, cardColor]) => [cardColor.slice(0, 3).toLowerCase(), emoji] as const),
  ["blk", "⚫"],
]);
const color = `\\[(?:${[...emojiByColorLabel.keys()].join("|")})[a-z]*\\.?\\]`;
const colors = `${color}(?:[ ]*/[ ]*${color})*`;
const cardHeader = new RegExp(
  [
    `^[ ]*Lv\\.?[ ]*(?<level>\\d+)[ ]*[-–—][ ]*(?<name>[^\\n]+)\\n\\s*`,
    `\\[(?<traits>[^\\]\\n]*)\\][ ]*(?<colorLabels>${colors})`,
    `(?:\\s*Play Cost:[ ]*(?<playCost>\\d+)(?:[ ]*\\|[ ]*\\[(?<digivolution>\\[[^\\n]+)\\])?)?`,
    `(?:[\\s|]*(?<dp>\\d+)[ ]*DP\\b)?`,
  ].join(""),
  "gimu",
);
const requirementLine =
  /^[ ]*(\[(?:Link|App Fusion|(?:DNA |Burst )?Digiv(?:olve|\.))\])[ ]*([^\n]*\bCost:[ ]*\d+)[ ]*$/gim;
const alternativeBreak = /(?<=\bCost:[ ]*\d+)[ ]*\/[ ]*/i;
const labeledCost = /[.:]?[ ]*\bCost:[ ]*(\d+)$/i;
const colorRequirement = new RegExp(`^\\[Digivolve\\] Lv\\.?[ ]*(\\d)[ ]*(${colors}): Cost (\\d+)$`, "i");
const wrappedLine = /^[ ]*\[(\[[^\n]*)\][ ]*$/gm;
const linkDpLine = /^[ ]*\[(\+[ ]*\d+[ ]*DP)\][ ]*$/gim;
const linkDivider = /^[ ]*-{3,}[ ]*\n\s*(?=\[Link\])/gim;
const securityDivider = /^[ ]*-{3,}[ ]*(?=\n\s*\[Security\])/gim;
const inheritedDivider = /^[ ]*-{3,}[ ]*$/gm;

export function rewriteLabeledCardTexts(text: string): string {
  const headers = [...text.matchAll(cardHeader)];
  const cardTexts = headers.map(
    (header, position) =>
      rewriteHeader(header.groups ?? {}) +
      rewriteBody(text.slice(header.index + header[0].length, headers[position + 1]?.index)),
  );
  return [text.slice(0, headers[0]?.index), ...cardTexts].join("");
}

function rewriteHeader({ level, name = "", traits, colorLabels, playCost, digivolution = "", dp }: HeaderValues) {
  const requirements = rewriteRequirements(digivolution).split("\n");
  return [
    [playCost && `(${playCost})`, getColorEmojis(colorLabels), ` ${name.trim()}`, dp && ` ${dp}`].join(""),
    ...requirements.flatMap((requirement) => {
      const [match, fromLevel, fromColors, cost] = colorRequirement.exec(requirement) ?? [];
      return match === undefined ? [] : [`${cost}${getColorEmojis(fromColors)} Lv. ${fromLevel}`];
    }),
    `Lv. ${level} ${traits}`,
    ...requirements.filter((requirement) => !colorRequirement.test(requirement)),
  ].join("\n");
}

function rewriteBody(text: string): string {
  return rewriteRequirements(text.replaceAll(wrappedLine, "$1"))
    .replaceAll(linkDpLine, "$1\nLink Effect:")
    .replaceAll(linkDivider, "")
    .replaceAll(securityDivider, "Security Effect:")
    .replaceAll(inheritedDivider, "Inherited Effect:");
}

function rewriteRequirements(text: string): string {
  return text.replaceAll(requirementLine, (_, label: string, alternatives: string) =>
    alternatives
      .split(alternativeBreak)
      .map(
        (alternative) => `${label.replace("Digiv.]", "Digivolve]")} ${alternative.replace(labeledCost, ": Cost $1")}`,
      )
      .join("\n"),
  );
}

function getColorEmojis(colorLabels = ""): string {
  return [...colorLabels.matchAll(/\[(\w{3})/g)]
    .map(([, label = ""]) => emojiByColorLabel.get(label.toLowerCase()))
    .join("");
}
