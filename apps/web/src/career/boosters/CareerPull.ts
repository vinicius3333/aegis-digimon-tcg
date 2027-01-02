import type { PackCard } from "@aegis/shared/packOpening/PackCard";

export type CareerPull = PackCard & { copies: number; isNew: boolean; isAlternate: boolean };
