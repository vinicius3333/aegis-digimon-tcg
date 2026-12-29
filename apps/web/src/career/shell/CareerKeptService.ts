import type { CareerService } from "@aegis/shared/career/CareerService";

export type CareerKeptService = typeof CareerService.ARENA | typeof CareerService.LAB | typeof CareerService.MISSIONS;
