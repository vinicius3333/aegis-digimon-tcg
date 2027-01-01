import { WordChange } from "@/customCards/editor/effects/WordChange";

type Params = { sentence: string; wording: string };
type ComparedText = { text: string; change: WordChange };

const PREPOSITION = /^(?:for|from|in|until|with)$/;

function splitWords(text: string): string[] {
  return text.match(/(?:\[[^\]]*\]|＜[^＞]*＞)[^\s[＜]*|\S+/g) ?? [];
}

function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/^[^\p{L}\p{N}+-]+|[^\p{L}\p{N}]+$/gu, "");
}

function listSharedLengths({ words, others }: { words: string[]; others: string[] }): number[][] {
  const lengths = Array.from({ length: words.length + 1 }, () => Array<number>(others.length + 1).fill(0));
  for (let row = words.length - 1; row >= 0; row -= 1) {
    for (let column = others.length - 1; column >= 0; column -= 1) {
      lengths[row]![column] =
        words[row] === others[column]
          ? 1 + lengths[row + 1]![column + 1]!
          : Math.max(lengths[row + 1]![column]!, lengths[row]![column + 1]!);
    }
  }
  return lengths;
}

function startAtPreposition(compared: readonly ComparedText[]): ComparedText[] {
  const pieces = compared.map((piece) => ({ ...piece }));
  for (const [index, piece] of pieces.entries()) {
    const before = pieces[index - 1];
    const after = pieces[index + 1];
    const words = piece.text.split(" ");
    const last = words.at(-1)!;
    if (
      piece.change === WordChange.ADDED.value &&
      before &&
      after &&
      PREPOSITION.test(last) &&
      before.text.endsWith(` ${last}`)
    ) {
      before.text = before.text.slice(0, -last.length - 1);
      piece.text = [last, ...words.slice(0, -1)].join(" ");
      after.text = `${last} ${after.text}`;
    }
  }
  return pieces;
}

export function compareWording({ sentence, wording }: Params): ComparedText[] {
  const ownWords = splitWords(sentence);
  const officialWords = splitWords(wording);
  const words = ownWords.map(normalizeWord);
  const others = officialWords.map(normalizeWord);
  const lengths = listSharedLengths({ words, others });
  const compared: ComparedText[] = [];

  function add(text: string, change: WordChange) {
    const previous = compared.at(-1);
    if (previous?.change === change) {
      previous.text += ` ${text}`;
    } else {
      compared.push({ text, change });
    }
  }

  let row = 0;
  let column = 0;
  while (row < words.length || column < others.length) {
    if (row < words.length && column < others.length && words[row] === others[column]) {
      add(officialWords[column]!, WordChange.KEPT.value);
      row += 1;
      column += 1;
    } else if (
      row < words.length &&
      (column === others.length || lengths[row + 1]![column]! >= lengths[row]![column + 1]!)
    ) {
      add(ownWords[row]!, WordChange.REMOVED.value);
      row += 1;
    } else {
      add(officialWords[column]!, WordChange.ADDED.value);
      column += 1;
    }
  }
  return startAtPreposition(compared);
}
