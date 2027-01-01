const attribute = "levels?|dp|(?:play|use) costs?|digivolution cards";
const limit = "less|lower|fewer|more|higher|greater";
const degree = "as (?:many|much|high|low)";

export const comparedPatterns = {
  lead: new RegExp(
    [
      `(?:an? ?)?(${attribute})(?: is| are)? (?:(${limit}) than or equal to|equal to or (${limit})(?: than| to)?|${degree} or (${limit}) (?:as|than)|${degree} as) `,
      `(?:${degree}|equal|the same) or (${limit}) (?:an? )?(${attribute}) (?:as|than) `,
      `${degree} (?:an? )?(${attribute}) as `,
    ].join("|"),
  ),
  same: /(?:the same|an? equal) (levels?|dp|play cost|number of digivolution cards|name|orientation) as /,
  reference:
    /the (?:number of |total )?(?:cards? in [a-z' ]+?(?:hand|security stacks?)|your security cards|digivolution cards this digimon has|this digimon's digivolution cards)|your opponent's memory|(?:the (?:levels?|dp|play cost) of )?(?:(?:this|that|the chosen|your chosen|the played|the deleted|the trashed|the returned|the placed|the suspended) (?:digimon|card)|the digimon (?:you played|this effect played|(?:played|suspended) (?:by|with) this effect|this effect suspended)|it)(?:'s(?: (?:levels?|dp|(?:play|use) cost|digivolution cards))?| has)?(?![\w-])/,
  trailingLimit: new RegExp(` or (${limit})(?![\\w-])`),
} as const;
