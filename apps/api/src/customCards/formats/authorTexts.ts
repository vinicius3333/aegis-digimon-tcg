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
  {
    written: { optionEffectText: "<Use Req. «[SEEKERS] trait»>" },
    printed: { optionEffectText: "<Use Req. ([SEEKERS] trait)>" },
  },
  {
    written: { effectText: "Also has Name:[Biyomon] and Trait:[Bird]" },
  },
  {
    written: { effectText: "[Rule] Name: Also treated as [Kokatorimon] and Trait: [Bird]" },
  },
  {
    written: { effectText: "[Rule] Name: Has [Leomon] in name." },
  },
  {
    written: {
      effectText:
        "[All Turns] When an Option card is placed under one of your Digimon as its bottom digivolution card, <Delay> ・<Draw 2>",
    },
  },
  {
    written: {
      effectText:
        "[All Turns] When any of your Digimon would leave the battle area, <Delay>. · 2 of your Digimon may DNA digivolve into [Fenriloogamon: Takemikazuchi] in your hand.",
    },
    printed: {
      effectText:
        "[All Turns] When any of your Digimon would leave the battle area, <Delay>.\n・2 of your Digimon may DNA digivolve into [Fenriloogamon: Takemikazuchi] in the hand.",
    },
  },
  {
    written: {
      effectText:
        "[All Turns] While your trash has 5 or more [Kiwimon], your opponent's effects don't affect this Digimon.",
    },
    printed: {
      effectText:
        "[All Turns] While you have 5 or more [Kiwimon] in your trash, your opponent's effects don't affect this Digimon.",
    },
  },
  {
    written: {
      effectText:
        "[All Turns][Once Per Turn] When security stacks are removed from, you may play 1 Digimon with 6000 DP or less with [Wizard] or [Evil Dragon] trait from your hand without paying the cost",
    },
    printed: {
      effectText:
        "[All Turns] [Once Per Turn] When security stacks are removed from, you may play 1 Digimon card with the [Wizard] or [Evil Dragon] trait and 6000 DP or less from your hand without paying the cost.",
    },
  },
  {
    written: {
      effectText:
        "[Breeding] [All Turns] All of your [Armor Form] trait Digimon get +1000 DP for each [Armor Form] trait card with a different name in your trash.",
    },
  },
  {
    written: { effectText: "[Digivolve] Lv.4 w/[Pulsemon] in text or [SEEKERS] trait: Cost 3" },
    printed: { effectText: "[Digivolve] Lv.4 w/[Pulsemon] in text or w/[SEEKERS] trait: Cost 3" },
  },
  {
    written: {
      effectText:
        "[End of Your Turn] By suspending this card, you may digivolve 1 of your Digimon into a Digimon of level 6 or lower with [Composite] trait from your trash paying the cost.",
    },
    printed: {
      effectText:
        "[End of Your Turn] By suspending this Tamer, 1 of your Digimon may digivolve into a level 6 or lower Digimon card with the [Composite] trait in the trash.",
    },
  },
  {
    written: {
      effectText:
        "[Main] By suspending this card, you may all of your Digimon of level 5 or lower with [Avian] or [Giant Bird] trait gain ＜Blocker＞ (including cards that enter later) for the turn, then all of your Digimon of level 5 or lower with [Holy Beast] or [Mythical Beast] trait gain ＜Alliance＞ (including cards that enter later) for the turn.",
    },
    printed: {
      effectText:
        "[Main] By suspending this Tamer, all of your level 5 or lower Digimon with the [Avian] or [Giant Bird] trait gain <Blocker> for the turn. Then, all of your level 5 or lower Digimon with the [Holy Beast] or [Mythical Beast] trait gain <Alliance> for the turn.",
    },
  },
  {
    written: {
      effectText: "[Main] Chose 1 of your Digimon. Then, return the rest of your Digimon at the bottom of your deck.",
    },
    printed: {
      effectText: "[Main] Choose 1 of your Digimon. Then, return all of your other Digimon to the bottom of the deck.",
    },
  },
  {
    written: {
      effectText:
        "[Main] [Once Per Turn] By trashing 1 of this Digimon's link cards, trash 1 digivolution card of all of your opponent's Digimon for each of your link cards. Then, you may link this card to 1 of your other Digimon in the battle area with the cost reduced by 2.",
    },
    printed: {
      effectText:
        "[Main] [Once Per Turn] By trashing 1 of this Digimon's link cards, trash 1 digivolution card from all of your opponent's Digimon for each of your link cards. Then, you may link this Digimon to 1 of your other Digimon with the cost reduced by 2.",
    },
  },
  {
    written: {
      effectText:
        "[Main] [Once Per Turn] Suspend 1 of your [Cyborg] or [Machine] trait Digimon to use 1 Option card from your hand or this Digimon's digivolution cards with its use cost reduced by 2.",
    },
    printed: {
      effectText:
        "[Main] [Once Per Turn] By suspending 1 of your [Cyborg] or [Machine] trait Digimon, you may use 1 Option card from your hand or this Digimon's digivolution cards with the use cost reduced by 2.",
    },
  },
  {
    written: {
      effectText:
        "[Main][Once Per Turn] You may play or use 1 card with [Sukamon] in text or the [Mutant] trait from your hand with the cost reduced by 2.",
    },
    printed: {
      effectText:
        "[Main] [Once Per Turn] You may play or use 1 card with [Sukamon] in its text or the [Mutant] trait from your hand with the cost reduced by 2.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] Reveal the top 3 cards of the deck, take 1 card with [D-Reaper] trait to the hand and take 1 card with [ADR-02 Searcher] in the name to the hand, then place the rest at the bottom of the deck.",
    },
    printed: {
      effectText:
        "[On Play] Reveal the top 3 cards of your deck. Add 1 card with the [D-Reaper] trait and 1 card with [ADR-02 Searcher] in its name among them to the hand. Return the rest to the bottom of the deck.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] Reveal the top 3 cards of the deck, take 1 card with [Wizard], [Dark Dragon] or [Evil Dragon] trait to the hand and take 1 card with [Tai Kamiya] as the exact name to the hand, then place the rest at the bottom of the deck.",
    },
    printed: {
      effectText:
        "[On Play] Reveal the top 3 cards of your deck. Add 1 card with the [Wizard], [Dark Dragon] or [Evil Dragon] trait and 1 [Tai Kamiya] among them to the hand. Return the rest to the bottom of the deck.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] Reveal the top 3 cards of your deck. Add 1 card with the [Beastkin], [Holy Beast] or [Giant Bird] trait and 1 card with the [Bird]/[Avian] in any of its traits. Return the rest to the bottom of the deck.",
    },
    printed: {
      effectText:
        "[On Play] Reveal the top 3 cards of your deck. Add 1 card with the [Beastkin], [Holy Beast] or [Giant Bird] trait and 1 card with [Bird] or [Avian] in any of its traits among them to the hand. Return the rest to the bottom of the deck.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] Reveal the top 3 cards of your deck. Among them, add 1 card with [Undead] or [Dark Animal] in its text and trash 1 such card . Return the rest to the bottom of the deck.",
    },
  },
  {
    written: { effectText: "[On Play] Trash 1 digivolution card of 1 of your opponent's Digimon (from the bottom)." },
    printed: { effectText: "[On Play] Trash the bottom digivolution card of 1 of your opponent's Digimon." },
  },
  {
    written: {
      effectText:
        "[On Play] You may play 1 Tamer card with [Undead] or [Dark Animal] in its text from your trash without playing the cost. Then you may play a level 3 Digimon card with the [Undead] trait from your trash without paying the cost",
    },
    printed: {
      effectText:
        "[On Play] You may play 1 Tamer card with [Undead] or [Dark Animal] in its text from your trash without paying the cost. Then, you may play 1 level 3 Digimon card with the [Undead] trait from your trash without paying the cost.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] Until your opponent's turn ends, none of their suspended Digimon or Tamers can unsuspend in their unsuspend phase. Then, this Digimon may attack.",
    },
    printed: {
      effectText:
        "[On Play] Until your opponent's turn ends, all of their suspended Digimon and Tamers can't unsuspend during their unsuspend phase. Then, this Digimon may attack.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] You may link 1 level 4 or lower Digimon card with the [Social] trait from this Digimon's digivolution cards or your trash to this Digimon without paying the cost.",
    },
    printed: {
      effectText:
        "[On Play] You may link 1 level 4 or lower Digimon card with the [Social] trait from your trash or this Digimon's digivolution cards to this Digimon without paying the cost.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] Unsuspend this Digimon. Then, you may use 1 Option card under this Digimon without paying the cost.",
    },
    printed: {
      effectText:
        "[On Play] Unsuspend this Digimon. Then, you may use 1 Option card from this Digimon's digivolution cards without paying the cost.",
    },
  },
  {
    written: {
      effectText:
        "[Start of Your Main Phase] By trashing 1 card with [Wizardmon] in its text or the [Wizard] trait from your hand, You may ＜Draw 1＞ and gain 1 memory.",
    },
    printed: {
      effectText:
        "[Start of Your Main Phase] By trashing 1 card with [Wizardmon] in its text or the [Wizard] trait from your hand, <Draw 1> and gain 1 memory.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] If you have a Digimon with the [Hero] or [Galaxy] trait, gain 1 memory. If you have both, <Draw 1>.",
    },
    printed: {
      effectText:
        "[On Play] If you have a Digimon with the [Hero] or [Galaxy] trait, gain 1 memory. Then, if you have a Digimon with the [Hero] trait and a Digimon with the [Galaxy] trait, <Draw 1>.",
    },
  },
  {
    written: {
      effectText:
        "[When Attacking] [Once Per Turn] By trashing 1 of this Digimon's link cards, trash any 1 of your opponent's security cards. Then, unsuspend 1 of your Digimon for each of this Digimon's link cards.",
    },
  },
  {
    written: {
      effectText:
        "[When Attacking] [Once Per Turn] By trashing the top 2 cards of your deck, delete 1 of your opponent's level 4 or lower Digimon. For every 2 [Armor Form] trait cards with different names in your trash, add 1 to this effect's level maximum.",
    },
  },
  {
    written: {
      effectText:
        "[When Attacking] [Once Per Turn] For every 2 face-down digivolution cards under this Digimon, suspend 1 of your opponent’s Digimon or Tamers. They can’t unsuspend during your opponent’s unsuspend phase.",
    },
    printed: {
      effectText:
        "[When Attacking] [Once Per Turn] Suspend 1 of your opponent's Digimon or Tamers for every 2 of this Digimon's face-down digivolution cards. They can't unsuspend in their next unsuspend phase.",
    },
  },
  {
    written: {
      effectText: "[When Attacking] [Once Per Turn] You may trash the top security card. If you did, <Recovery +1>.",
    },
    printed: {
      effectText:
        "[When Attacking] [Once Per Turn] You may trash your top security card. If you do, <Recovery +1 (Deck)>.",
    },
  },
  {
    written: {
      effectText:
        "[When Attacking][Once Per Turn] Draw 1 card, then if your hand has at least 6 cards, return 1 card in your hand with [Chronomon] in the text to the bottom of the deck.",
    },
    printed: {
      effectText:
        "[When Attacking] [Once Per Turn] <Draw 1>. Then, if you have 6 or more cards in your hand, return 1 card with [Chronomon] in its text from your hand to the bottom of the deck.",
    },
  },
  {
    written: {
      effectText:
        "[When Digivolving] If you have a Tamer at most 1, you may play 1 Tamer with [Tai Kamiya] as the exact name or with [Matt Ishida] as the exact name from your hand without paying the cost.",
    },
    printed: {
      effectText:
        "[When Digivolving] If you have 1 or fewer Tamers, you may play 1 [Tai Kamiya] or [Matt Ishida] from your hand without paying the cost.",
    },
  },
  {
    written: {
      effectText:
        "[When Digivolving] Place the top card of your deck and up to 1 card from your trash face down as this Digimon's bottom digivolution cards.",
    },
    printed: {
      effectText:
        "[When Digivolving] Place the top card of your deck face down as this Digimon's bottom digivolution card. Then, you may place 1 card from your trash face down as this Digimon's bottom digivolution card.",
    },
  },
  {
    written: {
      effectText:
        "[When Digivolving] You may play or use 1 white card from your trash with the cost reduced by 1 for each card in your opponent's trash.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] 1 of your Digimon with [Mutant] or [Machine] trait gains ＜Blocker＞ until the end of your opponent's turn, then the same target gets +2000 DP until the end of your opponent's turn.",
    },
    printed: {
      effectText:
        "[On Play] 1 of your Digimon with the [Mutant] or [Machine] trait gains <Blocker> and gets +2000 DP until the end of your opponent's turn.",
    },
  },
  {
    written: {
      effectText: "[Your Turn] For each of your other [Appmon] trait Digimon, this Digimon gains <Alliance>.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[All Turns] While this card is a card with [Chronomon] in the text or with [Leomon] in the text, this card gains ＜Guard＞",
    },
    printed: {
      inheritedEffectText: "[All Turns] While this Digimon has [Chronomon] or [Leomon] in its text, it gains <Guard>.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[All Turns] [Once Per Turn] When this Digimon suspends, suspend 1 of your opponent's as high or lower play cost Digimon or Tamers.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[End of Attack] This Digimon and any of your other Digimon may DNA digivolve into a Digimon card in the hand. Then, While this digimon has [Garudamon] or [Gryphonmon] in name, this Digimon gains ＜Barrier＞ for the turn.",
    },
    printed: {
      inheritedEffectText:
        "[End of Attack] This Digimon and 1 of your other Digimon may DNA digivolve into a Digimon card in the hand. Then, if this Digimon has [Garudamon] or [Gryphonmon] in its name, this Digimon gains <Barrier> for the turn.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[When Attacking] If this Digimon is [Kuwagamon], you may play 1 [Tentomon] or 1 [Gotsumon] from your security or trash without paying the cost.",
    },
    printed: {
      inheritedEffectText:
        "[When Attacking] If this Digimon is [Kuwagamon], you may play 1 [Tentomon] or 1 [Gotsumon] from your security stack or trash without paying the cost.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] If your opponent has no unsuspended digimon this digimon may digivolve in to a [Royal Knight] trait digimon in hand without paying the cost",
    },
    printed: {
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] If your opponent has no unsuspended Digimon, this Digimon may digivolve into a Digimon card with the [Royal Knight] trait in the hand without paying the cost.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[When Attacking][Once Per Turn] By paying this cost: trash your top security card (controller: your), you may unsuspend 1 of your Digimon (if you decline, stop here).",
    },
    printed: {
      inheritedEffectText:
        "[When Attacking] [Once Per Turn] By trashing your top security card, you may unsuspend 1 of your Digimon.",
    },
  },
  {
    written: {
      inheritedEffectText: "[Your Turn] If this card is a card with [Wizard] trait, this card gains ＜Execute＞",
    },
    printed: { inheritedEffectText: "[Your Turn] While this Digimon has the [Wizard] trait, it gains <Execute>." },
  },
  {
    written: {
      inheritedEffectText:
        "[Your Turn] This Digimon doesn't activate any [Security] effects on Option cards it checks.",
    },
    printed: {
      inheritedEffectText: "[Your Turn] This Digimon doesn't activate [Security] effects of Option cards it checks.",
    },
  },
  {
    written: { inheritedEffectText: "[Your Turn] This Digimon gets +2000 DP for the turn." },
    printed: { inheritedEffectText: "[Your Turn] This Digimon gets +2000 DP." },
  },
  {
    written: {
      inheritedEffectText:
        "[Your Turn] When this Digimon's top stacked card is trashed, this Digimon may digivolve into an [Armor Form] trait Digimon card in the hand with the digivolution cost reduced by 2.",
    },
    printed: {
      inheritedEffectText:
        "[Your Turn] When the top stacked card of this Digimon is trashed, this Digimon may digivolve into a Digimon card with the [Armor Form] trait in the hand with the digivolution cost reduced by 2.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[Your Turn] [Once Per Turn] When this Digimon deletes one of your opponent's Digimon by effect, <Draw 1>.",
    },
  },
  {
    written: {
      inheritedEffectText:
        "[Your Turn][Once Per Turn] When digivolution cards are added (watching this card): you may digivolve this card into a card with [Ravemon] as the exact name from your hand or your trash paying the cost (with the cost reduced by 0).",
    },
    printed: {
      inheritedEffectText:
        "[Your Turn] [Once Per Turn] When effects add digivolution cards to this Digimon, this Digimon may digivolve into [Ravemon] in the hand or trash.",
    },
  },
  {
    written: {
      optionEffectText:
        "[Main] 1 of your Digimon gets +9000 DP for the turn, then the same target (matching your Digimon) gains ＜Rush＞ for the turn, then the same target (matching your Digimon) gains ＜Security Attack +1＞ for the turn, then you may attack with the same target (matching your Digimon).",
    },
    printed: {
      optionEffectText:
        "[Main] 1 of your Digimon gets +9000 DP and gains <Rush> and <Security Attack +1> for the turn. Then, that Digimon may attack.",
    },
  },
  {
    written: {
      optionEffectText:
        "[Main] Place the top card of your deck face down as the bottom digivolution card of 1 of your Digimon. Then, that Digimon may unsuspend.",
    },
    printed: {
      optionEffectText:
        "[Main] Place the top card of your deck face down under 1 of your Digimon. Then, that Digimon may unsuspend.",
    },
  },
  {
    written: {
      securityEffectText:
        "[Security] You may play 1 level 5 or lower [Royal Knight] trait card from your hand or face-up security without paying the cost.",
    },
    printed: {
      securityEffectText:
        "[Security] You may play 1 level 5 or lower [Royal Knight] trait card from your hand or your face-up security cards without paying the cost.",
    },
  },
  {
    written: {
      effectText:
        "[On Play] Your opponent chooses 1 of their Digimon. Delete all of their other Digimon with the same level as it.",
    },
  },
];
