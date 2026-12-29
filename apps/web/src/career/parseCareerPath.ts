import type { CareerRoute } from "@/career/CareerRoute";
import { CareerSection } from "@/career/CareerSection";

const DETAIL_PATTERN = /^[\w-]+$/;

export function parseCareerPath(pathname: string): CareerRoute | undefined {
  if (pathname !== "/career" && !pathname.startsWith("/career/")) {
    return undefined;
  }
  const path = pathname.slice("/career/".length);
  const sections = Object.values(CareerSection);
  const exact = sections.find((section) => section.path === path);
  if (exact) {
    return { section: exact.value };
  }
  const separator = path.lastIndexOf("/");
  const id = path.slice(separator + 1);
  const parent = sections.find((section) => section.hasDetail && section.path === path.slice(0, separator));
  return parent && DETAIL_PATTERN.test(id) ? { section: parent.value, id } : undefined;
}
