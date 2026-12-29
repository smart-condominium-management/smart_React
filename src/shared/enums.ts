// Contract v1.2 Section 19 & Section 20 enumerations.
// Single source of truth for enum values across the frontend.

export const ROLES = ['RESIDENT', 'CONDO_ADMIN', 'GUARD', 'SUPER_ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const USER_STATUSES = ['PENDING_ACTIVATION', 'ACTIVE', 'SUSPENDED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const LANGUAGES = ['AM', 'OM', 'EN'] as const;
export type Language = (typeof LANGUAGES)[number];

export const CONDO_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export type CondoStatus = (typeof CONDO_STATUSES)[number];

export const ANNOUNCEMENT_TYPES = [
  'GENERAL',
  'SHOP_ALERT',
  'EMERGENCY',
  'EVENT',
  'MOURNING',
  'CELEBRATION',
] as const;
export type AnnouncementType = (typeof ANNOUNCEMENT_TYPES)[number];

export const AI_STATUSES = ['PENDING', 'OK', 'FALLBACK'] as const;
export type AiStatus = (typeof AI_STATUSES)[number];

export const ROOM_MODELS = ['STUDIO', 'ONE_BEDROOM', 'TWO_BEDROOM', 'THREE_BEDROOM'] as const;
export type RoomModel = (typeof ROOM_MODELS)[number];

export const ROOM_LISTING_STATUSES = ['AVAILABLE', 'RESERVED', 'RENTED', 'WITHDRAWN'] as const;
export type RoomListingStatus = (typeof ROOM_LISTING_STATUSES)[number];

export const EQUB_STATUSES = ['OPEN', 'ACTIVE', 'COMPLETED', 'CANCELLED'] as const;
export type EqubStatus = (typeof EQUB_STATUSES)[number];

export const EQUB_MEMBER_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'LEFT',
  'SUSPENDED',
] as const;
export type EqubMemberStatus = (typeof EQUB_MEMBER_STATUSES)[number];

export const EQUB_ROUND_STATUSES = [
  'SCHEDULED',
  'COLLECTING',
  'DRAWN',
  'PAID_OUT',
  'CANCELLED',
] as const;
export type EqubRoundStatus = (typeof EQUB_ROUND_STATUSES)[number];

export const IDDIR_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type IddirStatus = (typeof IDDIR_STATUSES)[number];

export const IDDIR_MEMBER_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'LEFT',
  'SUSPENDED',
] as const;
export type IddirMemberStatus = (typeof IDDIR_MEMBER_STATUSES)[number];

export const IDDIR_CLAIM_TYPES = ['FUNERAL', 'ILLNESS', 'EMERGENCY', 'OTHER'] as const;
export type IddirClaimType = (typeof IDDIR_CLAIM_TYPES)[number];

export const IDDIR_CLAIM_STATUSES = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'REJECTED',
  'PAID',
] as const;
export type IddirClaimStatus = (typeof IDDIR_CLAIM_STATUSES)[number];

export const CHARGE_TYPES = [
  'EQUB_CONTRIBUTION',
  'IDDIR_DUE',
  'GUARD_FEE',
  'SERVICE_CHARGE',
  'OTHER',
] as const;
export type ChargeType = (typeof CHARGE_TYPES)[number];

export const CHARGE_STATUSES = ['OPEN', 'PARTIAL', 'PAID', 'WAIVED'] as const;
export type ChargeStatus = (typeof CHARGE_STATUSES)[number];

export const PAYMENT_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['CBE', 'TELEBIRR', 'CASH', 'BANK_TRANSFER', 'OTHER'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const DISBURSEMENT_TYPES = ['EQUB_PAYOUT', 'IDDIR_CLAIM'] as const;
export type DisbursementType = (typeof DISBURSEMENT_TYPES)[number];

export const DISBURSEMENT_STATUSES = ['PENDING', 'PROCESSING', 'PAID', 'FAILED'] as const;
export type DisbursementStatus = (typeof DISBURSEMENT_STATUSES)[number];

export const REPORT_CATEGORIES = [
  'PLUMBING',
  'ELECTRICAL',
  'STRUCTURAL',
  'ELEVATOR',
  'CLEANING',
  'SECURITY',
  'NOISE',
  'OTHER',
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const REPORT_STATUSES = [
  'REPORTED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
export type ReportPriority = (typeof REPORT_PRIORITIES)[number];

export const LOST_FOUND_TYPES = ['LOST', 'FOUND'] as const;
export type LostFoundType = (typeof LOST_FOUND_TYPES)[number];

export const LOST_FOUND_CATEGORIES = [
  'ELECTRONICS',
  'DOCUMENTS',
  'KEYS',
  'CLOTHING',
  'JEWELRY',
  'OTHER',
] as const;
export type LostFoundCategory = (typeof LOST_FOUND_CATEGORIES)[number];

export const LOST_FOUND_STATUSES = ['OPEN', 'MATCHED', 'CLAIMED', 'ARCHIVED'] as const;
export type LostFoundStatus = (typeof LOST_FOUND_STATUSES)[number];

export const CHAT_TYPES = ['TEXT', 'PHOTO'] as const;
export type ChatType = (typeof CHAT_TYPES)[number];

export const PROMOTION_SCOPES = ['PLATFORM', 'CONDO'] as const;
export type PromotionScope = (typeof PROMOTION_SCOPES)[number];

export const PROMOTION_CATEGORIES = [
  'SHOP',
  'FOOD',
  'FASHION',
  'ELECTRONICS',
  'SERVICE',
  'PRODUCT',
  'EVENT',
  'OTHER',
] as const;
export type PromotionCategory = (typeof PROMOTION_CATEGORIES)[number];

export const PROMOTION_STATUSES = [
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'ACTIVE',
  'EXPIRED',
  'CANCELLED',
] as const;
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number];

export const PROMOTION_PAYMENT_STATUSES = ['UNPAID', 'PAID', 'REFUNDED'] as const;
export type PromotionPaymentStatus = (typeof PROMOTION_PAYMENT_STATUSES)[number];

export const PAYMENT_PROVIDERS = ['MANUAL', 'SIMULATOR', 'SHAPA'] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export const LEDGER_ACCOUNTS = [
  'TREASURY_CASH',
  'PLATFORM_CASH',
  'RESIDENT_RECEIVABLE',
  'EQUB_PAYABLE',
  'IDDIR_PAYABLE',
  'PROMOTION_REVENUE',
] as const;
export type LedgerAccount = (typeof LEDGER_ACCOUNTS)[number];

export const NOTIFICATION_TYPES = [
  'PAYMENT_CREATED',
  'PAYMENT_APPROVED',
  'PAYMENT_REJECTED',
  'ANNOUNCEMENT_PUBLISHED',
  'PROBLEM_CREATED',
  'PROBLEM_UPDATED',
  'EQUB_JOIN_REQUESTED',
  'EQUB_JOIN_DECIDED',
  'EQUB_ROUND_DRAWN',
  'IDDIR_JOIN_REQUESTED',
  'IDDIR_CLAIM_UPDATED',
  'LOST_FOUND_CREATED',
  'ROOM_LISTING_CREATED',
  'PROMOTION_PUBLISHED',
  'CHAT_REPLY',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const ERROR_CODES = [
  'VALIDATION_ERROR',
  'CONDO_CODE_INVALID',
  'UNIT_NOT_FOUND',
  'AMOUNT_EXCEEDS_BALANCE',
  'INVALID_CREDENTIALS',
  'UNAUTHORIZED',
  'TOKEN_EXPIRED',
  'ROLE_NOT_ALLOWED',
  'ACCOUNT_NOT_VERIFIED',
  'ACCOUNT_SUSPENDED',
  'PASSWORD_CHANGE_REQUIRED',
  'FORBIDDEN',
  'NOT_FOUND',
  'DUPLICATE_REFERENCE',
  'PHONE_ALREADY_REGISTERED',
  'FAYDA_ALREADY_REGISTERED',
  'INVALID_STATE',
  'ALREADY_PROCESSED',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];
