import type { TokenSpec } from "@aegis/shared/effects/ir/actions/play";

const describedTokens: Readonly<Record<string, TokenSpec>> = {
  "amon of crimson flame": { name: "Amon of Crimson Flame", keywords: [{ keyword: "Rush" }] },
  "umon of blue thunder": { name: "Umon of Blue Thunder", keywords: [{ keyword: "Blocker" }] },
  "athorenepor token": {
    name: "Atho, René & Por",
    keywords: [{ keyword: "Reboot" }, { keyword: "Blocker" }, { keyword: "Decoy", colors: ["Red", "Black"] }],
  },
  paishu: { name: "Paishu", color: "Yellow", dp: 6000, keywords: [{ keyword: "Blocker" }, { keyword: "Guard" }] },
  "uka no mitama": { name: "Uka no Mitama", keywords: [{ keyword: "Rush" }] },
  "fujitsumon token": { name: "Fujitsumon Token", kind: "Digimon", color: "Purple", dp: 3000 },
};

export function describeToken(name: string): string | TokenSpec {
  return describedTokens[name.toLowerCase()] ?? name;
}
