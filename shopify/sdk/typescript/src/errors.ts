export class SiqoError extends Error {
  readonly code: string;
  readonly httpStatus: number | null;

  constructor(message: string, code = "", httpStatus: number | null = null) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export class ApiError extends SiqoError {}
export class AuthenticationError extends SiqoError {}
export class IdempotencyError extends ApiError {}
export class NetworkError extends SiqoError {}
export class TimeoutError extends NetworkError {}
export class SignatureVerificationError extends SiqoError {}
export class ConfigurationError extends SiqoError {}
