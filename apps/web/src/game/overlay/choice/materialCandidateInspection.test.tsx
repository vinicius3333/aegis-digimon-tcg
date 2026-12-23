// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { assemblyRequirementFor } from "@aegis/shared";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { hoverZoomPreference } from "@/design/hoverZoomPreference";
import { AssemblyMaterialOverlay } from "@/game/overlay/choice/AssemblyMaterialOverlay";
import { DigiXrosCandidateGrid } from "@/game/overlay/choice/DigiXrosCandidateGrid";
import { I18nProvider, translator } from "@/i18n";

beforeEach(() => {
  localStorage.setItem("aegis.locale", "en");
  vi.useFakeTimers();
  hoverZoomPreference.setEnabled(true);
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
    matches: query === "(hover: hover) and (pointer: fine)",
    media: query,
    onchange: null,
    addEventListener: vi.fn<MediaQueryList["addEventListener"]>(),
    removeEventListener: vi.fn<MediaQueryList["removeEventListener"]>(),
    addListener: vi.fn<MediaQueryList["addListener"]>(),
    removeListener: vi.fn<MediaQueryList["removeListener"]>(),
    dispatchEvent: vi.fn<MediaQueryList["dispatchEvent"]>(),
  }));
});

afterEach(() => {
  cleanup();
  hoverZoomPreference.setEnabled(false);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function renderAssembly() {
  render(
    <I18nProvider>
      <AssemblyMaterialOverlay
        playingCardId="EX13-023"
        requirements={assemblyRequirementFor("EX13-023")!}
        candidates={[
          { instanceId: "veemon", cardId: "EX13-017" },
          { instanceId: "agumon", cardId: "ST1-03" },
        ]}
        onConfirm={vi.fn<(materialInstanceIds: string[]) => void>()}
        onSkip={vi.fn<() => void>()}
      />
    </I18nProvider>,
  );
}

function renderDigiXros() {
  render(
    <I18nProvider>
      <DigiXrosCandidateGrid
        items={[
          { instanceId: "veemon", cardId: "EX13-017", zone: "trash" },
          { instanceId: "agumon", cardId: "ST1-03", zone: "trash" },
        ]}
        emptyText=""
        eligibleCandidateIds={new Set(["veemon"])}
        picks={[]}
        pickedTrash={0}
        pickedUnderTamer={0}
        trashMax={1}
        underTamerMax={0}
        onToggle={vi.fn<() => void>()}
        t={translator("en")}
      />
    </I18nProvider>,
  );
}

it.each([
  { picker: "Assembly", renderPicker: renderAssembly },
  { picker: "DigiXros", renderPicker: renderDigiXros },
])("lets the player inspect every $picker material, including ones that cannot be picked", ({ renderPicker }) => {
  renderPicker();
  for (const { name, disabled } of [
    { name: "Veemon", disabled: false },
    { name: "Agumon", disabled: true },
  ]) {
    const candidate = screen.getByRole<HTMLButtonElement>("button", { name: `${name} (trash)` });
    expect(candidate.disabled).toBe(disabled);
    const tile = candidate.parentElement!;
    fireEvent.mouseEnter(tile, { clientX: 200, clientY: 300 });
    act(() => vi.advanceTimersByTime(150));
    expect(screen.getByTestId("card-zoom-preview").querySelector("img")?.alt).toBe(name);
    fireEvent.mouseLeave(tile);
    expect(screen.queryByTestId("card-zoom-preview")).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: `Open ${name}` }).disabled).toBe(false);
  }
});

it("opens the full card without picking it as a material", () => {
  renderAssembly();
  fireEvent.click(screen.getByRole("button", { name: "Open Veemon" }));
  expect(screen.getByRole("button", { name: "Veemon (trash)", hidden: true }).getAttribute("aria-pressed")).toBe(
    "false",
  );
});
