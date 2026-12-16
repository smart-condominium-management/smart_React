import { ErrorCode } from "./enums";

const MESSAGES = {
  [ErrorCode.VALIDATION_ERROR]: "Some fields are invalid. Please check and try again.",
  [ErrorCode.UNAUTHORIZED]: "Your session has expired. Please sign in again.",
  [ErrorCode.TOKEN_EXPIRED]: "Your session has expired. Please sign in again.",
  [ErrorCode.FORBIDDEN]: "You don't have permission to do that.",
  [ErrorCode.NOT_FOUND]: "The requested record was not found.",
  [ErrorCode.INVALID_CREDENTIALS]: "Incorrect phone number or password.",
  [ErrorCode.ROLE_NOT_ALLOWED]:
    "This account cannot use the web dashboard. Admins only.",
  [ErrorCode.ACCOUNT_NOT_VERIFIED]:
    "This account is not verified yet. Contact the committee.",
  [ErrorCode.ACCOUNT_SUSPENDED]: "This account has been suspended.",
  [ErrorCode.PASSWORD_CHANGE_REQUIRED]:
    "You must change your password before continuing.",
  [ErrorCode.RATE_LIMITED]: "Too many attempts. Please wait and try again.",
  [ErrorCode.CONDO_CODE_INVALID]: "Invalid condominium code.",
  [ErrorCode.PHONE_ALREADY_REGISTERED]: "This phone number is already registered.",
  [ErrorCode.FAYDA_ALREADY_REGISTERED]: "This Fayda number is already registered.",
  [ErrorCode.INTERNAL_ERROR]: "Server error. Please try again later.",
};

export function getErrorMessage(code, fallback = "Something went wrong.") {
  return MESSAGES[code] || fallback;
}