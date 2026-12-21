import type { CompiledCard } from "@aegis/shared";
import { registerIrCard } from "../../engine/effects/interpreter.js";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Security",
      actions: [
        {
          kind: "PlaceUnder",
          position: "bottom",
          target: {
            filter: {
              controller: "mine",
              nameOrTrait: [
                {
                  tokens: ["ADR-02 Searcher"],
                  match: "name",
                },
              ],
            },
            count: 1,
          },
          destination: {
            filter: {
              controller: "mine",
              nameOrTrait: [
                {
                  tokens: ["Mother D-Reaper"],
                  match: "name",
                },
              ],
            },
            count: 1,
          },
          mixedSources: { battleAreaPermanents: true, hand: true },
          optional: true,
        },
      ],
      isSecurity: true,
    },
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "PlaceUnder",
          position: "bottom",
          target: {
            filter: {
              controller: "mine",
              nameOrTrait: [
                {
                  tokens: ["ADR-02 Searcher"],
                  match: "name",
                },
              ],
            },
            count: 1,
          },
          destination: {
            filter: {
              controller: "mine",
              nameOrTrait: [
                {
                  tokens: ["Mother D-Reaper"],
                  match: "name",
                },
              ],
            },
            count: 1,
          },
          mixedSources: { battleAreaPermanents: true, hand: true },
          optional: true,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX2-048", compiled);
