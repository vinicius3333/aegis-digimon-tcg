import { clauseStart } from "#api/customCards/suggestion/printed/clauseStart";

const verbs = [
  "activate|add|attack|delete|digivolve|draw|end|gain|hatch|link|make|move|place|play|return|reveal|search|suspend|trash|unsuspend",
  "use|<[a-z][^<>]{0,40}>",
].join("|");
const paying = "adding|deleting|losing|paying|placing|returning|revealing|suspending|trashing|unsuspending";
const words = "[^.,:・]{1,160}";
const costLast = new RegExp(
  `${clauseStart}(you (?:may|can) )?((?:${verbs}) ${words}?) by ((?:${paying}) ${words})(?=\\.|$)`,
  "gi",
);
const conditionLast = new RegExp(
  `${clauseStart.replace(",]", "]")}((?!\\[|if\\b|when\\b|while\\b)${words}?) (if|while) ((?:you|your|it|it's|this|that|there|there's|no|none) ${words})(?=\\.|$)`,
  "gi",
);
const permitted = new RegExp(`${clauseStart}you can (?=(?:${verbs})\\b)`, "gi");
const unclearScope =
  / (?:and|or(?! ?(?:lower|higher|less|more|fewer|digimon|tamers?|options?|\[|trash(?! \d)))|only|as|even|except|instead|if) /i;
const chosenFreely = /^(?:add|attack|digivolve|hatch|link|play|search|use)\b/i;

export function restateOrder(text: string): string {
  return text
    .replace(costLast, (clause, start = "", choice = "", action = "", cost = "") =>
      unclearScope.test(` ${action} `)
        ? clause
        : `${start}by ${cost}, ${choice && chosenFreely.test(action) ? "you may " : ""}${action}`,
    )
    .replace(conditionLast, (clause, start = "", action = "", link = "", condition = "") =>
      unclearScope.test(` ${action} `) || /^you (?:do|did)\b/i.test(condition)
        ? clause
        : `${start}${link} ${condition}, ${action}`,
    )
    .replace(permitted, "$1you may ");
}
