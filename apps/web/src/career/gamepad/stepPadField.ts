type Params = { field: HTMLElement; delta: -1 | 1 };

function stepNumber({ field, delta }: { field: HTMLInputElement; delta: -1 | 1 }): void {
  if (delta < 0) {
    field.stepDown();
  } else {
    field.stepUp();
  }
}

export function stepPadField({ field, delta }: Params): boolean {
  if (field instanceof HTMLSelectElement) {
    const next = field.selectedIndex + delta;
    if (next < 0 || next >= field.options.length) {
      return true;
    }
    field.selectedIndex = next;
  } else if (field instanceof HTMLInputElement && (field.type === "range" || field.type === "number")) {
    stepNumber({ field, delta });
  } else {
    return false;
  }
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}
