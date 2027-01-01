export const customCardsPasteEn = {
  "cardLab.pasteCards.title": "Import cards",
  "cardLab.pasteCards.label": "Text or JSON of your cards",
  "cardLab.pasteCards.hint":
    "Paste the cards one after another. Each card starts with a line that has its cost and color, or only its color for a Digi-Egg. It can also start with its level and name, as in “Lv.4 - Name”.",
  "cardLab.pasteCards.jsonTitle": "Cards in JSON",
  "cardLab.pasteCards.jsonHelp":
    "Paste a list of cards, or open a file. To add the effects of a card, put its effect script in “script”.",
  "cardLab.pasteCards.jsonFile": "Open a JSON file",
  "cardLab.pasteCards.jsonExample": "Use the JSON example",
  "cardLab.pasteCards.jsonFields": "Fields of a card",
  "cardLab.pasteCards.jsonProblem": "Line {line}, column {column}: {message}",
  "cardLab.pasteCards.script": "With effect script",
  "cardLab.pasteCards.scriptProblems":
    "Problems in the effect script: {count}. You can correct them after you add the card.",
  "cardLab.pasteCards.tooLong": "This text is too long. Paste fewer cards at a time.",
  "cardLab.pasteCards.read": "Cards read: {count}",
  "cardLab.pasteCards.count": "Cards to add: {count}. Places left in this set: {free}.",
  "cardLab.pasteCards.unread": "Lines Aegis did not read: {count}",
  "cardLab.pasteCards.unplaced": "Lines Aegis did not place: {count}",
  "cardLab.pasteCards.problems": "Cards with a problem: {count}",
  "cardLab.pasteCards.missing": "Aegis cannot add this card. Missing or not allowed: {fields}",
  "cardLab.pasteCards.manualNote":
    "Cards with effect text start as Manual. To let Aegis run the effects, open the card and go to the Effects step.",
  "cardLab.pasteCards.scriptNote":
    "Aegis does not compare an effect script with the text of its card. Open each card with a script and check its effects.",
  "cardLab.pasteCards.imageNote":
    "After you add the cards, Aegis makes their images. Keep this page open until they are ready.",
  "cardLab.pasteCards.tooMany": "This set does not have room for all these cards. Cards to leave out: {count}.",
  "cardLab.pasteCards.noRoom": "Aegis did not add any cards. Places left in this set: {count}.",
  "cardLab.pasteCards.refused":
    "Aegis did not add any cards. “{name}” has text or a value that is not allowed. Change the card or leave it out.",
  "cardLab.pasteCards.add": "Add cards",
  "cardLab.pasteCards.adding": "Adding cards…",
  "cardLab.pasteCards.added": "Cards added: {count}",
  "cardLab.cardImages.title": "Make card images",
  "cardLab.cardImages.running": "Aegis is drawing each card and saving its image. Keep this page open.",
  "cardLab.cardImages.progress": "{done} of {total}",
  "cardLab.cardImages.busy": "The server is busy. Aegis will wait a few seconds and try again.",
  "cardLab.cardImages.leftCount": "Cards without an image: {count}",
  "cardLab.cardImages.stopped": "Aegis stopped because {failed} cards in a row failed. Cards it did not try: {count}.",
  "cardLab.cardImages.left":
    "Your cards are saved. You cannot publish or test this set until every card has an image. To finish later, select “Make card images” above the card list.",
  "cardLab.cardImages.continue": "Keep going",
  "cardLab.cardImages.stop": "Stop and close",
  "cardLab.cardImages.done": "Card images made: {count}",
} as const;
