import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";

export function getCareerPath({ section, id }: CareerRoute): string {
  const entry = Object.values(CareerSection).find((candidate) => candidate.value === section);
  return ["/career", entry?.path, id].filter(Boolean).join("/");
}
