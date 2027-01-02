import { cleanup, render, screen } from "@testing-library/react";
import type { DecisionRequest } from "@aegis/shared/protocol/events";
import { Perk } from "@aegis/shared/roguelike/Perk";
import { afterEach, expect, it, vi } from "vitest";
import { decisionEffectSource } from "@/game/matchLog";
import { DecisionOverlay } from "@/game/overlay/choice/DecisionOverlay";
import { I18nProvider } from "@/i18n/I18nProvider";

afterEach(cleanup);

it("asks for the card with the words of the perk, not with the last card that had an effect", () => {
  const request: DecisionRequest = {
    decisionId: "rescue",
    seat: 0,
    kind: "selectCards",
    promptText: "Choose a Digimon to play",
    options: { candidateInstanceIds: ["card"], min: 1, max: 1, perk: Perk.RESCUE.value },
  };
  const sourceCardId = decisionEffectSource(request, [
    { kind: "effectResolved", seat: 0, sourceCardId: "ST3-08" },
  ] as never);
  expect(sourceCardId).toBeUndefined();
  render(
    <I18nProvider>
      <DecisionOverlay
        request={request}
        sourceCardId={sourceCardId}
        candidates={[{ instanceId: "card", cardId: "BT1-009", sourceCount: 0 }]}
        picks={[]}
        onTogglePick={vi.fn<() => void>()}
        onRespond={vi.fn<() => void>()}
      />
    </I18nProvider>,
  );
  expect(
    screen.getByRole("heading", { name: "Play 1 Digimon of level 5 or lower from your trash for free." }),
  ).toBeTruthy();
});
