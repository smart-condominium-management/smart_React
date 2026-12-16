import axios from 'axios';
import { ERROR_CODES, type ErrorCode } from '../enums';
import { ApiErrorBodySchema } from './schemas';

export interface ApiErrorDetail {
  field: string;
  issue: string;
}

export const ERROR_CODE_KEYS: Record<ErrorCode, string> = {
  VALIDATION_ERROR: 'errors.VALIDATION_ERROR',
  CONDO_CODE_INVALID: 'errors.CONDO_CODE_INVALID',
  UNIT_NOT_FOUND: 'errors.UNIT_NOT_FOUND',
  AMOUNT_EXCEEDS_BALANCE: 'errors.AMOUNT_EXCEEDS_BALANCE',
  INVALID_CREDENTIALS: 'errors.INVALID_CREDENTIALS',
  UNAUTHORIZED: 'errors.UNAUTHORIZED',
  TOKEN_EXPIRED: 'errors.TOKEN_EXPIRED',
  ROLE_NOT_ALLOWED: 'errors.ROLE_NOT_ALLOWED',
  ACCOUNT_NOT_VERIFIED: 'errors.ACCOUNT_NOT_VERIFIED',
  ACCOUNT_SUSPENDED: 'errors.ACCOUNT_SUSPENDED',
  PASSWORD_CHANGE_REQUIRED: 'errors.PASSWORD_CHANGE_REQUIRED',
  FORBIDDEN: 'errors.FORBIDDEN',
  NOT_FOUND: 'errors.NOT_FOUND',
  DUPLICATE_REFERENCE: 'errors.DUPLICATE_REFERENCE',
  PHONE_ALREADY_REGISTERED: 'errors.PHONE_ALREADY_REGISTERED',
  FAYDA_ALREADY_REGISTERED: 'errors.FAYDA_ALREADY_REGISTERED',
  INVALID_STATE: 'errors.INVALID_STATE',
  ALREADY_PROCESSED: 'errors.ALREADY_PROCESSED',
  PAYLOAD_TOO_LARGE: 'errors.PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE: 'errors.UNSUPPORTED_MEDIA_TYPE',
  RATE_LIMITED: 'errors.RATE_LIMITED',
  INTERNAL_ERROR: 'errors.INTERNAL_ERROR',
};

export const FALLBACK_ERROR_KEY = 'errors.UNKNOWN_ERROR';
export const NETWORK_ERROR_KEY = 'errors.NETWORK_ERROR';
export const TIMEOUT_ERROR_KEY = 'errors.TIMEOUT_ERROR';

const KNOWN_ERROR_CODE_SET = new Set<string>(ERROR_CODES);

export function isKnownErrorCode(code: string): code is ErrorCode {
  return KNOWN_ERROR_CODE_SET.has(code);
}

/**
 * Returns the i18n key for an API error code, falling back safely for
 * unrecognised codes (e.g. upload errors that omit a standard error code).
 * Never surfaces raw server `error.message` to the UI.
 */
export function getErrorMessageKey(code: string | null | undefined): string {
  if (!code) {
    return FALLBACK_ERROR_KEY;
  }
  if (code === 'NETWORK_ERROR') {
    return NETWORK_ERROR_KEY;
  }
  if (code === 'TIMEOUT_ERROR') {
    return TIMEOUT_ERROR_KEY;
  }
  if (isKnownErrorCode(code)) {
    return ERROR_CODE_KEYS[code];
  }
  return FALLBACK_ERROR_KEY;
}

export class ApiError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly details: ApiErrorDetail[];

  constructor(code: string, status: number, details: ApiErrorDetail[] = []) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function parseApiError(err: unknown): ApiError {
  if (err instanceof ApiError) {
    return err;
  }

  if (axios.isAxiosError(err)) {
    const status = err.response?.status ?? 0;

    if (err.code === 'ECONNABORTED') {
      return new ApiError('TIMEOUT_ERROR', status);
    }

    if (!err.response) {
      return new ApiError('NETWORK_ERROR', 0);
    }

    const parsed = ApiErrorBodySchema.safeParse(err.response.data);
    if (parsed.success) {
      return new ApiError(parsed.data.error.code, status, parsed.data.error.details ?? []);
    }

    if (status === 401) {
      return new ApiError('UNAUTHORIZED', status);
    }
    if (status === 403) {
      return new ApiError('FORBIDDEN', status);
    }
    if (status === 404) {
      return new ApiError('NOT_FOUND', status);
    }
    if (status === 413) {
      return new ApiError('PAYLOAD_TOO_LARGE', status);
    }
    if (status === 415) {
      return new ApiError('UNSUPPORTED_MEDIA_TYPE', status);
    }
    if (status === 429) {
      return new ApiError('RATE_LIMITED', status);
    }
    if (status >= 500) {
      return new ApiError('INTERNAL_ERROR', status);
    }
    return new ApiError('UNKNOWN_ERROR', status);
  }

  return new ApiError('UNKNOWN_ERROR', 0);
}
