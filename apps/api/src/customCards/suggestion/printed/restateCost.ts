import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { ClauseValue } from "#api/customCards/suggestion/ClauseTemplate";
import type { FoldedClause } from "#api/customCards/suggestion/printed/FoldedClause";
import { joinCardChoices } from "#api/customCards/suggestion/printed/joinCardChoices";

type Params = { clause: FoldedClause; subject?: Target };

const slotOrArticle = /#|\[\*\]|\b(?:one(?= of (?:your|their)\b)|an?(?= \{cards\}))|(?<=^[a-z]+ing )(?=\{cards\})/g;
const ownPart = /\bits (?=(?:top|bottom|digivolution|link)\b)/g;
const placedSelf = /^placing this (?:digimon|tamer) as $/;
const otherHolder = /\b(?:your|their|under)\b/;
const rewrites: readonly (readonly [RegExp, string])[] = [
  [/ in any order\b/, ""],
  [/ and (delete|place|return|suspend|trash)(?= )/g, " and $1ing"],
  [/ and ([a-z]+)eing /g, " and $1ing "],
  [/\bon top of (?=this (?:digimon|card)'s digivolution cards)/, "at the top of "],
  [/^trashing # cards of the same level (?=(?:from|in|of) )/, "trashing # same-level cards "],
  [/\bthis card's (?=digivolution cards)/, "this digimon's "],
  [
    /\bthe bottom ((?:# )?(?:face-down )?digivolution cards?) (?:of|from|under) this digimon\b/,
    "this digimon's bottom $1",
  ],
  [
    /\ball (?:of )?(?:this digimon's digivolution cards|digivolution cards (?:from under|of) this digimon)\b/,
    "all cards from this digimon's digivolution cards",
  ],
  [/^placing (.+) (?:at|on) (?=the (?:top|bottom) of (?:the|your) deck$)/, "returning $1 to "],
  [/^returning (.+) at (?=the (?:top|bottom) of (?:the|your) deck$)/, "returning $1 to "],
];

export function restateCost({ clause, subject }: Params): FoldedClause {
  const owner = getOwner(subject);
  const { values, filters } = clause;
  const text = rewrites.reduce(
    (restated, [pattern, wording]) => restated.replace(pattern, wording),
    clause.text.replace(ownPart, (part, start: number) => {
      const before = clause.text.slice(0, start);
      if (otherHolder.test(before)) {
        return part;
      }
      return before.includes("this digimon") && !placedSelf.test(before) ? "this digimon's " : `${owner} `;
    }),
  );
  return joinCardChoices(countArticles({ text, values, filters }));
}

function getOwner(subject: Target | undefined): string {
  if (subject?.isSelf) {
    return "this digimon's";
  }
  return subject?.sourceRef === "triggerSubject" ? "that digimon's" : "its";
}

function countArticles({ text, values, filters }: FoldedClause): FoldedClause {
  if (!filters[0]?.excludeSelf && /^[a-z]+ing \{cards\}/.test(text)) {
    return { text, values, filters };
  }
  const counted: ClauseValue[] = [];
  let nextSlot = 0;
  const restated = text.replace(slotOrArticle, (found) => {
    if (found === "#" || found === "[*]") {
      counted.push(values[nextSlot++] ?? 0);
      return found;
    }
    counted.push(1);
    return found === "" ? "# " : "#";
  });
  return { text: restated, values: counted, filters };
}
