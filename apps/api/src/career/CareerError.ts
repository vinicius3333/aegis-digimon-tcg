import { CareerErrorCode } from "@aegis/shared/career/CareerErrorCode";

export class CareerError extends Error {
  readonly status: number;

  constructor(readonly code: CareerErrorCode) {
    super(code);
    this.status = Object.values(CareerErrorCode).find((entry) => entry.value === code)!.status;
  }
}
