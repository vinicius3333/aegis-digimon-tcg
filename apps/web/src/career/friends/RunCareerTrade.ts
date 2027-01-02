import type { CareerTradeResult } from "@aegis/shared/career/trades/CareerTradeContracts";

type Params = { action: () => Promise<CareerTradeResult>; notice: string };

export type RunCareerTrade = (params: Params) => Promise<boolean>;
