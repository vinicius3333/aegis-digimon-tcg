import { CustomTextSection } from "#shared/customCards/CustomTextSection";
import type { ScriptGrammar } from "#shared/customCards/script/ScriptGrammar";
import { CardColor } from "#shared/schema/enums";

const customKeywordList = { array: { min: 1, max: 4, items: { text: "customKeyword" } } } as const;
const customTokenList = { array: { min: 1, max: 4, items: { text: "customToken" } } } as const;
const playCostMin = { number: { min: 0, max: 20 } };
const flag = { booleans: [true, false] };
const dpLimit = { number: { min: 1, max: 15000 } };
const dpChange = { number: { min: -15000, max: 15000 } };
const colorLimit = { number: { min: 1, max: 7 } };
const colorNames = Object.values(CardColor).filter((color) => color !== CardColor.None);
const colorList = { array: { min: 1, max: colorNames.length, items: { values: colorNames } } };
const lowerCaseColors = colorNames.map((color) => color.toLowerCase());
const fewestCounted = { number: { min: 1, max: 15 } };
const label = { text: "label" } as const;
const prose = { text: "prose" } as const;
const playerResourceEvent = (event: string) => ({
  keys: {
    kind: { values: ["SubTrigger"] },
    event: { values: [event] },
    sourceFilter: { family: "Filter" },
    actions: { array: { min: 1, max: 4, items: { family: "Action" } } },
    condition: { family: "Condition" },
    fireCondition: { family: "Condition" },
    cost: { family: "Cost" },
    optional: flag,
    abortOnDecline: flag,
    oncePerTurnKey: label,
    raw: prose,
    effectTextPart: prose,
  },
  needs: [["actions", "event"]],
});
const allStacksUnit = { values: ["digivolutionCardsOfAllFiltered"] };

export const customOnlyScriptGrammar: ScriptGrammar = {
  builtInReferences: [],
  families: {
    CompiledCard: {
      variants: {
        "": {
          keys: {
            printedOnly: { array: { min: 1, max: 20, items: { text: "prose" } } },
            printedOnlyClauses: { array: { min: 1, max: 20, items: { family: "PrintedOnlyClause" } } },
          },
        },
      },
    },
    CardEffect: { variants: { "": { keys: { customKeywords: customKeywordList } } } },
    Filter: {
      variants: {
        "": {
          keys: {
            customKeywords: customKeywordList,
            excludeCustomKeywords: customKeywordList,
            dpAtMost: dpLimit,
            playCostGte: playCostMin,
            colorCount: colorLimit,
            colorCountMin: colorLimit,
          },
        },
      },
    },
    "DigiXrosMaterial.nameOrTrait": { variants: { "": { keys: { match: { values: ["name"] } } } } },
    Target: { variants: { "": { keys: { sourceRef: { values: ["battleOpponent"] } } } } },
    DigivolutionRequirement: {
      variants: {
        "": {
          keys: {
            colors: colorList,
            minNameStackMatch: { values: ["contains", "exact"] },
            basePlayCostMin: playCostMin,
          },
        },
      },
    },
    "PlayWithoutCostAction.dpCeilingModifier": { variants: { "": { keys: { amount: dpLimit } } } },
    Scaling: { variants: { "": { keys: { bonus: dpChange, floor: fewestCounted, unit: allStacksUnit } } } },
    "Scaling+amount": {
      variants: { "": { keys: { amount: dpChange, bonus: dpChange, floor: fewestCounted, unit: allStacksUnit } } },
    },
    "RevealAddAction.add.orDispositions": { variants: { "": { keys: { to: { values: ["link"] } } } } },
    "DnaDigivolveRequirement.materials": { variants: { "": { keys: {}, needs: [["level"]] } } },
    GrantStaticObjectGrant: {
      variants: {
        undefined: {
          keys: { color: { values: [...lowerCaseColors, ...colorNames.map((color) => `otherThan${color}`)] } },
        },
      },
    },
    Condition: {
      variants: {
        digivolvedFromMatchesFilter: {
          keys: {
            kind: { values: ["digivolvedFromMatchesFilter"] },
            filter: { family: "Filter" },
            raw: { text: "prose" },
          },
          needs: [["filter"]],
        },
        triggerPlayedByEffectSource: { keys: { filter: { family: "Filter" } }, needs: [["filter"]] },
        selfHasCustomKeyword: {
          keys: {
            kind: { values: ["selfHasCustomKeyword"] },
            customKeyword: { text: "customKeyword" },
            raw: { text: "prose" },
          },
          needs: [["customKeyword"]],
        },
      },
    },
    Action: {
      variants: {
        ActivateMain: { keys: { fromTopCard: { booleans: [true] } } },
        Delete: { keys: { dpCeiling: dpLimit } },
        Digivolve: {
          keys: {
            asLevel: { number: { min: 1, max: 8 } },
            placementCost: { family: "DigivolutionRequirement.placementCost" },
          },
        },
        DisableTimingEffect: {
          keys: {
            timings: {
              array: {
                min: 1,
                max: 4,
                items: { values: ["onDeletion", "onPlay", "whenAttacking", "whenDigivolving"] },
              },
            },
            duration: { values: ["forTheTurn"] },
          },
        },
        DigivolveViaPlacement: { keys: {}, needs: [["into", "placeCost"]] },
        DeleteByDPBudget: { keys: { baseBudget: dpLimit } },
        DynamicDigivolutionNames: { keys: { levelMax: { number: { min: 1, max: 7 } } } },
        GainTriggeredEffect: { keys: { gainedTrigger: { values: ["EndOfAttack"] } } },
        "GrantStatic/color": { keys: { tokens: colorList } },
        MinDpFloor: { keys: { floor: dpLimit } },
        ModifyDP: { keys: { duration: { values: ["forTheAttack"] } } },
        PayMemoryUpTo: { keys: { amount: dpLimit } },
        "Replacement/wouldBePlayed": {
          keys: { duration: { values: ["forTheTurn"] }, consumeOnActivate: { booleans: [true] } },
        },
        Restrict: { keys: { blockers: { family: "Filter" } } },
        RevealAdd: { keys: { isPrivate: { booleans: [true] } } },
        "SubTrigger/whenEffectDraws": playerResourceEvent("whenEffectDraws"),
        "SubTrigger/whenEffectGainsMemory": playerResourceEvent("whenEffectGainsMemory"),
        RepeatPerCount: { keys: { times: { number: { min: 1, max: 15 } } }, needs: [["action", "times"]] },
        WaiveColorRequirement: { keys: { color: { values: lowerCaseColors } } },
        GainCustomKeyword: {
          keys: {
            kind: { values: ["GainCustomKeyword"] },
            customKeyword: { text: "customKeyword" },
            target: { family: "Target" },
            duration: { values: ["forTheTurn", "permanent", "untilOpponentTurnEnd", "untilYourTurnEnd"] },
            includeLaterEntrants: flag,
            condition: { family: "Condition" },
            cost: { family: "Cost" },
            optional: flag,
            abortOnDecline: flag,
            raw: { text: "prose" },
            effectTextPart: { text: "prose" },
          },
          needs: [["customKeyword", "duration", "target"]],
        },
        PlayCustomToken: {
          keys: {
            kind: { values: ["PlayCustomToken"] },
            customTokens: customTokenList,
            count: { number: { min: 1, max: 4 } },
            payCost: flag,
            placedAs: { values: ["opponentDigimon"] },
            suspended: flag,
            bindResultAs: { text: "binds" },
            scaling: { family: "Scaling" },
            condition: { family: "Condition" },
            cost: { family: "Cost" },
            optional: flag,
            payCostBeforeOptional: flag,
            abortOnDecline: flag,
            raw: { text: "prose" },
            effectTextPart: { text: "prose" },
          },
          needs: [["count", "customTokens", "payCost"]],
        },
      },
    },
    PrintedOnlyClause: {
      variants: {
        "": {
          keys: {
            section: { values: Object.values(CustomTextSection).map(({ value }) => value) },
            text: { text: "prose" },
            occurrence: { number: { min: 0, max: 999 } },
          },
          needs: [["section", "text", "occurrence"]],
        },
      },
    },
  },
};
