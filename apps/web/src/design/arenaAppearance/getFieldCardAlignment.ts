import { FieldCardAlignment } from "@/design/arenaAppearance/FieldCardAlignment";

export function getFieldCardAlignment(value: unknown) {
  return Object.values(FieldCardAlignment).find((entry) => entry.value === value) ?? FieldCardAlignment.CENTER;
}
