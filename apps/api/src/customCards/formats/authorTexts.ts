import type { SuggestCustomScriptRequest } from "@aegis/shared/customCards/CustomScriptSuggestionContracts";

type AuthorText = { written: SuggestCustomScriptRequest; printed?: SuggestCustomScriptRequest };

export const authorTexts: readonly AuthorText[] = [
  {
    written: {
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] If this Digimon has the [Armor Form] trait, you may activate 1 [Main] effect on this top stacked card's Option side.",
    },
  },
  {
    written: {
      effectText:
        "[When Attacking] Until your opponent's turn ends, this Digimon can't be deleted other than by battle.",
    },
    printed: {
      effectText:
        "[When Attacking] Until your opponent's turn ends, this Digimon can't be deleted other than in battle.",
    },
  },
  {
    written: {
      optionEffectText:
        "[Main] Choose 1 of your opponent's Digimon. Then, return the rest of their Digimon to the bottom of their deck.",
    },
    printed: {
      optionEffectText:
        "[Main] Choose 1 of your opponent's Digimon. Then, return all of their other Digimon to the bottom of their deck.",
    },
  },
  {
    written: {
      effectText:
        "[All Turns] When any of your [Royal Base] trait Digimon with DigiXros requirements would be played, by suspending this Tamer, cards from under your Tamers can also be placed for their DigiXros.",
    },
    printed: {
      effectText:
        "[All Turns] When any of your [Royal Base] trait Digimon with DigiXros requirements would be played, by suspending this Tamer, you may place cards from under your Tamers as digivolution cards for a DigiXros.",
    },
  },
  {
    written: {
      effectText: "While you have a [Royal Base] trait Digimon in play, you may ignore this card's color requirements.",
    },
    printed: {
      effectText:
        "While you have a Digimon with the [Royal Base] trait, you may ignore this card's color requirements.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[All Turns] While you have no other Digimon in the battle area, this Digimon gets +3000 DP.",
    },
    printed: { inheritedEffectText: "[All Turns] While you have no other Digimon, this Digimon gets +3000 DP." },
  },
  {
    written: {
      effectText:
        "[When Attacking] [Once Per Turn] You may play 1 [Social], [Tool] or [Game] trait Digimon card from this Digimon's linked cards without paying the cost.",
    },
    printed: {
      effectText:
        "[When Attacking] [Once Per Turn] You may play 1 [Social], [Tool] or [Game] trait Digimon card from this Digimon's link cards without paying the cost.",
    },
  },
  {
    written: {
      linkEffectText:
        "[All Turns] When this Digimon would leave the battle area, by trashing one of his link cards, it doesn't leave.",
    },
    printed: {
      linkEffectText:
        "[All Turns] When this Digimon would leave the battle area, by trashing 1 of its link cards, it doesn't leave.",
    },
  },
  {
    written: {
      effectText:
        "[Your Turn] [Once Per Turn] When this Digimon gets linked, you may play 1 [Appmon] trait Tamer card from your hand reducing the cost by 2.",
    },
    printed: {
      effectText:
        "[Your Turn] [Once Per Turn] When this Digimon gets linked, you may play 1 [Appmon] trait Tamer card from your hand with the cost reduced by 2.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] You may use 1 Option card with the [Royal Base] trait in your hand, reducing its cost by 2.",
    },
    printed: {
      effectText:
        "[On Play] You may use 1 Option card with the [Royal Base] trait from your hand with the cost reduced by 2.",
    },
  },
  {
    written: {
      effectText:
        "[When Digivolving] You may play 1 [Sea Beast] trait Digimon card from this Digimon's digivolution cards with its play cost reduced by 3.",
    },
    printed: {
      effectText:
        "[When Digivolving] You may play 1 [Sea Beast] trait Digimon card from this Digimon's digivolution cards with the play cost reduced by 3.",
    },
  },
  {
    written: {
      effectText:
        "[All Turns] [Once Per Turn] When any your [DigiPolice] or [SEEKERS] trait Tamers are played by any effect, you may delete 1 of your opponent's Tamers.",
    },
    printed: {
      effectText:
        "[All Turns] [Once Per Turn] When any of your [DigiPolice] or [SEEKERS] trait Tamers are played by effects, you may delete 1 of your opponent's Tamers.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] By trashing your top deck card, you may play or use 1 [Royal Base] trait card from your hand or trash with the cost reduced by 3.",
    },
    printed: {
      effectText:
        "[On Play] By trashing the top card of your deck, you may play or use 1 [Royal Base] trait card from your hand or trash with the cost reduced by 3.",
    },
  },
  {
    written: {
      effectText:
        "[On Deletion] You may link this card to 1 of your other Digimon in the battle area without paying the cost.",
    },
    printed: { effectText: "[On Deletion] You may link this card to 1 of your other Digimon without paying the cost." },
  },
  {
    written: {
      optionEffectText:
        "[Main] Add your top security card to your hand. Then, place this card face-up on top of your security.",
    },
    printed: {
      optionEffectText:
        "[Main] Add your top security card to the hand. Then, place this card face up as the top security card.",
    },
  },
  {
    written: { inheritedEffectText: "[All Turns] This Digimon gains +1000 DP for each card face-up in your security." },
    printed: {
      inheritedEffectText: "[All Turns] This Digimon gets +1000 DP for each of your face-up security cards.",
    },
  },
  {
    written: {
      effectText:
        "[Start of Your Main Phase] By trashing 1 card with the [SoC] or [SEEKERS] in your hand, gain 1 memory.",
    },
    printed: {
      effectText:
        "[Start of Your Main Phase] By trashing 1 card with the [SoC] or [SEEKERS] trait in your hand, gain 1 memory.",
    },
  },
  {
    written: {
      inheritedEffectText: "[All Turns] This [SoC] or [SEEKERS] trait Digimon gains <Alliance> and <Blocker>.",
    },
    printed: {
      inheritedEffectText: "[All Turns] This Digimon with the [SoC] or [SEEKERS] trait gains <Alliance> and <Blocker>.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[All Turns] [Once Per Turn] When this Digimon would leave the battle area, you may trash 1 Option card from its digivolution cards to prevent it from leaving.",
    },
    printed: {
      inheritedEffectText:
        "[All Turns] [Once Per Turn] When this Digimon would leave the battle area, by trashing 1 Option card from its digivolution cards, it doesn't leave.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] You may trash 1 card with the [Royal Base] trait from your hand to <Draw 2>.",
    },
    printed: {
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] By trashing 1 card with the [Royal Base] trait in your hand, <Draw 2>.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] Delete 1 of your opponent's Digimon wth as much DP as this Digimon or less.",
    },
    printed: {
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] Delete 1 of your opponent's Digimon with as much or less DP as this Digimon.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] You may play one [Hawkmon] or [Aquilamon] from your hand without paying its cost. Then, Give to 1 of your opponents digimon - 2000 DP For the turn.",
    },
    printed: {
      effectText:
        "[On Play] You may play 1 [Hawkmon] or [Aquilamon] from your hand without paying the cost. Then, 1 of your opponent's Digimon gets -2000 DP for the turn.",
    },
  },
  {
    written: {
      effectText:
        "[All Turns] When Tamer cards are placed in this Digimon's digivolution cards, you may activate 1 of its [When Digivolving] effects",
    },
    printed: {
      effectText:
        "[All Turns] When Tamer cards are placed in this Digimon's digivolution cards, you may activate 1 of this Digimon's [When Digivolving] effects.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] Reveal the top 3 cards of your deck. Add 1 card with [Pulsemon] in its text or the [SEEKERS] trait among them to your hand. Return the rest the bottom of the deck.",
    },
    printed: {
      effectText:
        "[On Play] Reveal the top 3 cards of your deck. Add 1 card with [Pulsemon] in its text or the [SEEKERS] trait among them to your hand. Return the rest to the bottom of the deck.",
    },
  },
];
