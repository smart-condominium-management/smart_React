// Condominium status (Contract §8.1 / §19)
export const CondoStatus = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
};

// Promotion lifecycle (Contract §17 / seed data)
export const PromotionStatus = {
  PENDING_REVIEW: "PENDING_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
};

export const PromotionPaymentStatus = {
  UNPAID: "UNPAID",
  PAID: "PAID",
};

export const PromotionScope = {
  PLATFORM: "PLATFORM",
  CONDO: "CONDO",
};

export const PromotionCategory = {
  FOOD: "FOOD",
  SHOP: "SHOP",
  SERVICE: "SERVICE",
  HEALTH: "HEALTH",
  EDUCATION: "EDUCATION",
  OTHER: "OTHER",
};

// Roles (Contract §6)
export const Role = {
  RESIDENT: "RESIDENT",
  CONDO_ADMIN: "CONDO_ADMIN",
  SUPER_ADMIN: "SUPER_ADMIN",
  GUARD: "GUARD",
};

// Languages (Contract §5.1 / §5.3)
export const Language = {
  AM: "AM",
  OM: "OM",
  EN: "EN",
};

// Client app header value (Contract §5.1)
export const CLIENT_APP = "react-web";

// Error codes from Contract §5.5 / §7 / §8
export const ErrorCode = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  TOKEN_EXPIRED: "TOKEN_EXPIRED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  ROLE_NOT_ALLOWED: "ROLE_NOT_ALLOWED",
  ACCOUNT_NOT_VERIFIED: "ACCOUNT_NOT_VERIFIED",
  ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
  PASSWORD_CHANGE_REQUIRED: "PASSWORD_CHANGE_REQUIRED",
  RATE_LIMITED: "RATE_LIMITED",
  CONDO_CODE_INVALID: "CONDO_CODE_INVALID",
  PHONE_ALREADY_REGISTERED: "PHONE_ALREADY_REGISTERED",
  FAYDA_ALREADY_REGISTERED: "FAYDA_ALREADY_REGISTERED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
};