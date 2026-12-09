import type { ApiErrorCode } from '../../shared/contract.ts';

export class ApiProblem extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
