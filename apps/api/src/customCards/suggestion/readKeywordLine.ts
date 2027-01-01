import type { CardEffect } from "@aegis/shared/effects/ir/card";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { getMaterialReferences } from "#api/customCards/suggestion/getMaterialReferences";
import { hasOnlyMaterialFacts } from "#api/customCards/suggestion/hasOnlyMaterialFacts";
import { listPrintedMaterials } from "#api/customCards/suggestion/listPrintedMaterials";
import { normalizeClauseText } from "#api/customCards/suggestion/normalizeClauseText";
import type { PrintedMaterial } from "#api/customCards/suggestion/PrintedMaterial";
import type { ScriptPiece } from "#api/customCards/suggestion/ScriptPiece";

type Params = { text: string; isInherited: boolean };
type KeywordReader = {
  keyword: RegExp;
  reminder: RegExp;
  isEffectOnly?: boolean;
  read: (params: { specifier: string; raw: string }) => CardEffect[] | undefined;
};

const color = "(?:red|blue|yellow|green|black|purple|white)";
const partitionPart = String.raw`(?:${color}(?:/${color})* lv\.\d+|\[[^[\]]+\])`;
const facts = new RegExp(String.raw`\[[^\]]+\]|\d+|\b${color}\b`, "gi");

const readers: readonly KeywordReader[] = [
  {
    keyword: /^[＜<]Decode \((.+)\)[＞>]/i,
    reminder: /^when this digimon would leave the battle area other than in battle, you may play 1 /i,
    read: readDecode,
  },
  {
    keyword: new RegExp(String.raw`^[＜<]Partition \((${partitionPart} [&+] ${partitionPart})\)[＞>]`, "i"),
    reminder: /^when this digimon with each of the specified digivolution cards would leave the battle area /i,
    read: ({ raw }) => [createKeywordEffect({ keyword: "Partition", raw })],
  },
  {
    keyword: new RegExp(
      String.raw`^[＜<]Decoy \((${color}(?:/${color})*|\[[^[\]/]+\](?:/\[[^[\]/]+\])*(?: trait)?)\)[＞>]`,
      "i",
    ),
    reminder:
      /^when (?:one of )?your other .+ would be deleted by an opponent's effect, you may delete this digimon to /i,
    isEffectOnly: true,
    read: ({ raw }) => [createKeywordEffect({ keyword: "Decoy", raw })],
  },
  {
    keyword: /^[＜<]Digisorption -(\d+)[＞>]/i,
    reminder:
      /^when one of your digimon (?:would digivolve|digivolves) into this card from your hand, you may suspend 1 /i,
    isEffectOnly: true,
    read: readDigisorption,
  },
  {
    keyword: /^[＜<]Succession [(«](.+)[)»][＞>]/i,
    reminder: /^this digimon gains all effects other than <succession> /i,
    isEffectOnly: true,
    read: ({ specifier }) => readSuccession(specifier),
  },
  {
    keyword: /^\[Hand\] ?\[Counter\] ?[＜<]Blast DNA Digivolve ?\((\[[^[\]()]+\] ?\+ ?\[[^[\]()]+\])\)[＞>]/i,
    reminder: /^1 of your specified digimon and 1 specified card in hand may dna digivolve into this card\.?$/i,
    isEffectOnly: true,
    read: () => [{ trigger: "Counter", actions: [], isFromHand: true, keywords: [{ keyword: "BlastDNADigivolve" }] }],
  },
];

export function readKeywordLine({ text, isInherited }: Params): ScriptPiece | undefined {
  for (const { keyword, reminder, isEffectOnly, read } of readers) {
    const [printed, specifier] = keyword.exec(text.trim()) ?? [];
    if (printed === undefined || specifier === undefined || (isEffectOnly && isInherited)) {
      continue;
    }
    const rest = normalizeClauseText(text.trim().slice(printed.length)).replace(/^\.\s*/, "");
    const [, explanation] = /^\((.+)\)\.?$/.exec(rest) ?? [];
    const isOnlyReminder =
      rest === "" ||
      (explanation !== undefined && reminder.test(explanation) && hasNoOtherFacts({ explanation, specifier }));
    const effects = isOnlyReminder
      ? read({ specifier: normalizeClauseText(specifier), raw: printed.replace(/^</, "＜").replace(/>$/, "＞") })
      : undefined;
    return effects && { effects };
  }
  return undefined;
}

function hasNoOtherFacts({ explanation, specifier }: { explanation: string; specifier: string }): boolean {
  const known = new Set((specifier.match(facts) ?? []).map((fact) => fact.toLowerCase()));
  return (explanation.match(facts) ?? []).every((fact) => fact === "1" || known.has(fact.toLowerCase()));
}

function createKeywordEffect(keyword: NonNullable<CardEffect["keywords"]>[number]): CardEffect {
  return { trigger: "Static", actions: [], keywords: [keyword] };
}

function readDecode({ specifier, raw }: { specifier: string; raw: string }): CardEffect[] | undefined {
  const filters = listPrintedMaterials({ text: specifier, separatedBy: "alternative" })?.map(getSourceFilter);
  const [filter, ...orFilters] = filters?.filter((known) => known !== undefined) ?? [];
  if (filter === undefined || orFilters.length + 1 !== filters?.length) {
    return undefined;
  }
  return [
    createKeywordEffect({ keyword: "Decode", raw }),
    {
      trigger: "AllTurns",
      actions: [
        {
          kind: "Replacement",
          event: "wouldLeavePlay",
          leaveCause: "otherThanBattle",
          sourceFilter: { isSelfRef: true },
          actions: [
            {
              kind: "PlayWithoutCost",
              target: { filter, ...(orFilters.length > 0 && { orFilters }), count: 1 },
              fromOwnDigivolutionStack: true,
              payCost: false,
              playedByDecode: true,
              optional: true,
            },
          ],
        },
      ],
    },
  ];
}

function readSuccession(specifier: string): CardEffect[] | undefined {
  const [material, ...others] = listPrintedMaterials({ text: specifier, separatedBy: "alternative" }) ?? [];
  const filter = material && others.length === 0 ? getSourceFilter(material) : undefined;
  return (
    filter && [
      {
        trigger: "Static",
        keywordEffect: "Succession",
        actions: [
          {
            kind: "GrantStatic",
            target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
            grant: "effects",
            filter,
            topmostOnly: true,
            excludeKeywords: ["Succession"],
            duration: "permanent",
          },
        ],
      },
    ]
  );
}

function getSourceFilter(material: PrintedMaterial): Filter | undefined {
  const { colors, level, references, hasPlayCost } = material;
  const named = references && getMaterialReferences({ material, fields: {} });
  const isReadable =
    hasOnlyMaterialFacts({ material, facts: ["colors", "level", "references", "hasPlayCost"] }) &&
    hasPlayCost !== false &&
    (level !== undefined || references !== undefined) &&
    (references === undefined || named !== undefined);
  return isReadable
    ? {
        controller: "mine",
        kind: ["Digimon"],
        ...(colors && { colors }),
        ...(level && { levelComparison: level }),
        ...(hasPlayCost && { playCostGte: 0 }),
        ...named,
      }
    : undefined;
}

function readDigisorption({ specifier, raw }: { specifier: string; raw: string }): CardEffect[] {
  const amount = Number(specifier);
  return [
    {
      trigger: "Static",
      actions: [
        {
          kind: "Replacement",
          event: "wouldDigivolve",
          mode: "reduceCost",
          amount,
          cost: {
            kind: "suspend",
            target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 },
            optional: true,
          },
          raw,
        },
      ],
      keywords: [{ keyword: "Digisorption", amount: -amount, raw }],
    },
  ];
}
