// @vitest-environment jsdom
import { getCardDefinition } from "@aegis/shared";
import { AppmonGrade } from "@aegis/shared/customCards/AppmonGrade";
import { registerCustomCardDefinitions } from "@aegis/shared/customCards/registerCustomCardDefinitions";
import { releaseCustomCardDefinitions } from "@aegis/shared/customCards/releaseCustomCardDefinitions";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, onTestFinished, vi } from "vitest";
import { createCustomBuildPayload } from "@/customCards/testkit/createCustomBuildPayload";
import { I18nProvider } from "@/i18n/I18nProvider";
import { ArenaPermanentInspector } from "@/game/ArenaPermanentInspector";
import { buildPrintedCardDetail } from "@/game/permanentDetail";
import { Side } from "@/game/side";
import { normalizeKeywordBrackets } from "@/game/keywordReminders";

afterEach(cleanup);

function renderFieldInspector(cardId: string) {
  render(
    <I18nProvider>
      <ArenaPermanentInspector
        detail={{ ...buildPrintedCardDetail(cardId), printedOnly: false }}
        inspection={{ side: Side.Viewer, container: null }}
        onZoom={vi.fn<(cardId: string, artId?: string) => void>()}
        onClose={vi.fn<() => void>()}
      />
    </I18nProvider>,
  );
  return screen.getByRole("dialog");
}

it.each(["EX11-027", "BT21-009"])("shows the link effect, link cost and link DP of %s on the field", (cardId) => {
  const definition = getCardDefinition(cardId)!;
  const panel = renderFieldInspector(cardId);
  expect(panel.querySelector('[data-role="printed-linked"]')?.textContent).toContain(
    normalizeKeywordBrackets(definition.linkEffect!),
  );
  expect(panel.querySelector('[data-role="link-requirement"]')?.textContent).toBe(definition.linkRequirement!.trim());
  expect(panel.textContent).toContain(`Link DP +${definition.linkDp!.toLocaleString("en")}`);
});

it("shows the digivolution cost by Appmon grade of a custom card", () => {
  const facts = { level: 6, gradeEvoCost: { grade: AppmonGrade.ULTIMATE.value, memoryCost: 4 } };
  const { definition } = createCustomBuildPayload({ cards: [{ cardNumber: 6, facts }] }).cards[0]!;
  onTestFinished(() => releaseCustomCardDefinitions([definition.cardId]));
  registerCustomCardDefinitions([definition]);
  expect(renderFieldInspector(definition.cardId).textContent).toContain("4 · Ult.");
});

it("keeps inherited and security text hidden for a Digimon on the field", () => {
  const panel = renderFieldInspector("ST1-07");
  expect(panel.querySelector('[data-role="printed-inherited"]')).toBeNull();
  expect(panel.querySelector('[data-role="printed-linked"]')).toBeNull();
  expect(panel.querySelector('[data-role="link-requirement"]')).toBeNull();
});
