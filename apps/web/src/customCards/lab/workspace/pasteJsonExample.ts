import { pasteCardExamples } from "@/customCards/editor/details/pasteCardExamples";

const script = {
  effects: [
    { trigger: "OnPlay", actions: [{ kind: "Draw", amount: 1, controller: "mine" }] },
    {
      trigger: "YourTurn",
      actions: [
        {
          kind: "ModifyDP",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          amount: 1000,
          duration: "permanent",
        },
      ],
      isInherited: true,
    },
  ],
};

export const pasteJsonExample = JSON.stringify(
  [{ ...pasteCardExamples.Digimon.facts, script }, pasteCardExamples.Option.facts, pasteCardExamples.Tamer.facts],
  null,
  2,
);
