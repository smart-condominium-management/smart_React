import { z } from 'zod';
import {
  AI_STATUSES,
  ANNOUNCEMENT_TYPES,
  EQUB_MEMBER_STATUSES,
  EQUB_STATUSES,
  IDDIR_CLAIM_STATUSES,
  IDDIR_CLAIM_TYPES,
  IDDIR_MEMBER_STATUSES,
  IDDIR_STATUSES,
  LANGUAGES,
  LOST_FOUND_CATEGORIES,
  LOST_FOUND_STATUSES,
  LOST_FOUND_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  PROMOTION_CATEGORIES,
  PROMOTION_PAYMENT_STATUSES,
  PROMOTION_SCOPES,
  PROMOTION_STATUSES,
  REPORT_CATEGORIES,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  ROLES,
  ROOM_LISTING_STATUSES,
  ROOM_MODELS,
  USER_STATUSES,
} from '../enums';
import type { paths } from './openapi.types';

// OpenAPI type references where schemas exist in contract/openapi.json
export type OpenApiLoginResponse =
  paths['/api/v1/auth/login']['post']['responses']['200']['content']['application/json'];
export type OpenApiAuthUser =
  paths['/api/v1/auth/me']['get']['responses']['200']['content']['application/json'];
export type OpenApiApprovePaymentResponse =
  paths['/api/v1/admin/payments/{id}/approve']['post']['responses']['200']['content']['application/json'];
export type OpenApiAnnouncement =
  paths['/api/v1/announcements']['post']['responses']['201']['content']['application/json'];

// ---------------------------------------------------------------- Error envelope
export const ApiErrorDetailSchema = z.object({
  field: z.string(),
  issue: z.string(),
});

export const ApiErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(ApiErrorDetailSchema).optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;

// ---------------------------------------------------------------- Auth
export const CondoRefSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  code: z.string(),
});

export const UnitRefSchema = z.object({
  id: z.string().uuid(),
  label: z.string(),
});

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  roles: z.array(z.enum(ROLES)),
  preferredLanguage: z.enum(LANGUAGES),
  status: z.enum(USER_STATUSES),
  mustChangePassword: z.boolean(),
  condo: CondoRefSchema.nullable(),
  unit: UnitRefSchema.nullable(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const ResetResidentPasswordResponseSchema = z.object({
  userId: z.string().min(1),
  fullName: z.string(),
  phoneNumber: z.string(),
  tempPassword: z.string().min(1),
  mustChangePassword: z.boolean(),
  message: z.string(),
});
export type ResetResidentPasswordResponse = z.infer<typeof ResetResidentPasswordResponseSchema>;

export const LoginResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number().int().positive(),
  mustChangePassword: z.boolean(),
  user: AuthUserSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

// ---------------------------------------------------------------- Payments (9a)
// Note: Verified against live GET /admin/payments?status=PENDING (payer.unit returns `{ unitNo }` only; raw DB columns stripped at boundary)
export const AdminPaymentPayerUnitSchema = z.object({
  unitNo: z.string(),
  floorNo: z.number().int().optional(),
  block: z.object({ name: z.string() }).optional(),
});

export const AdminPaymentPayerSchema = z.object({
  fullName: z.string(),
  unit: AdminPaymentPayerUnitSchema.nullable().optional(),
});

export const AdminPaymentItemSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid().optional(),
  referenceNumber: z.string(),
  amount: z.string(),
  method: z.enum(PAYMENT_METHODS),
  status: z.enum(PAYMENT_STATUSES),
  receiptUrl: z.string().nullable().optional(),
  rejectionReason: z.string().nullable().optional(),
  approvedAt: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
  payer: AdminPaymentPayerSchema.optional(),
});
export type AdminPaymentItem = z.infer<typeof AdminPaymentItemSchema>;

export const PaymentAllocationSchema = z.object({
  chargeId: z.string().min(1),
  amount: z.string(),
});
export type PaymentAllocation = z.infer<typeof PaymentAllocationSchema>;

export const ApprovePaymentResponseSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(PAYMENT_STATUSES),
  referenceNumber: z.string(),
  amount: z.string(),
  method: z.enum(PAYMENT_METHODS),
  createdAt: z.string(),
  approvedAt: z.string().nullable(),
  allocations: z.array(PaymentAllocationSchema),
  remainingBalance: z.string(),
});
export type ApprovePaymentResponse = z.infer<typeof ApprovePaymentResponseSchema>;

export const RejectPaymentResponseSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(PAYMENT_STATUSES),
  rejectionReason: z.string().nullable().optional(),
  approvedAt: z.string().nullable().optional(),
});
export type RejectPaymentResponse = z.infer<typeof RejectPaymentResponseSchema>;

export const CashPaymentResponseSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(PAYMENT_STATUSES),
  referenceNumber: z.string(),
  amount: z.string(),
  method: z.enum(PAYMENT_METHODS),
  approvedAt: z.string().nullable().optional(),
  createdAt: z.string(),
  allocations: z.array(PaymentAllocationSchema).optional(),
});
export type CashPaymentResponse = z.infer<typeof CashPaymentResponseSchema>;

// ---------------------------------------------------------------- Residents (9b)
// Security rule (Appendix B + C Step 4 update): keep frontIdUrl & backIdUrl optional
// for display via blob fetch when present (never logged or stored in browser storage);
// expose faydaIdMasked as non-sensitive ID reference while stripping passwordHash,
// faydaIdHash, faydaIdEncrypted, createdById, and deletedAt at boundary.
export const ResidentUnitSchema = z.object({
  id: z.string().uuid(),
  floorNo: z.number().int(),
  unitNo: z.string(),
  block: z.object({
    id: z.string().uuid(),
    name: z.string(),
    floors: z.number().int().nullable().optional(),
  }),
});

export const AdminResidentItemSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  phoneNumber: z.string(),
  email: z.string().nullable(),
  mustChangePassword: z.boolean().optional(),
  roles: z.array(z.enum(ROLES)),
  status: z.enum(USER_STATUSES),
  preferredLanguage: z.enum(LANGUAGES),
  faydaIdMasked: z.string().nullable().optional(),
  frontIdUrl: z.string().nullable().optional(),
  backIdUrl: z.string().nullable().optional(),
  verifiedAt: z.string().nullable(),
  lastLoginAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
  unit: ResidentUnitSchema.nullable(),
});
export type AdminResidentItem = z.infer<typeof AdminResidentItemSchema>;

// ---------------------------------------------------------------- Dashboard (9c)
export const DashboardStatsSchema = z.object({
  pendingPayments: z.number().int(),
  pendingResidents: z.number().int(),
  openClaims: z.number().int(),
});

export const DashboardNeedsAttentionClaimSchema = z.object({
  id: z.string().min(1),
  type: z.string().optional(),
  reason: z.string().optional(),
  amountRequested: z.string().optional(),
  status: z.string().optional(),
  createdAt: z.string().optional(),
  claimant: z.object({ fullName: z.string() }).optional(),
});

export const DashboardNeedsAttentionReportSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  category: z.string().optional(),
  priority: z.string().optional(),
  status: z.string().optional(),
  createdAt: z.string().optional(),
});

export const DashboardNeedsAttentionEqubSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  status: z.string().optional(),
  currentRound: z.number().int().optional(),
  maxMembers: z.number().int().optional(),
});

export const DashboardActivityItemSchema = z.object({
  id: z.string().min(1),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().min(1),
  metadata: z.record(z.unknown()).nullable(),
  createdAt: z.string(),
  actor: z.object({ fullName: z.string() }),
});
export type DashboardActivityItem = z.infer<typeof DashboardActivityItemSchema>;

export const AdminDashboardSchema = z.object({
  stats: DashboardStatsSchema,
  needsAttention: z.object({
    claims: z.array(DashboardNeedsAttentionClaimSchema),
    reports: z.array(DashboardNeedsAttentionReportSchema),
    equbs: z.array(DashboardNeedsAttentionEqubSchema),
  }),
  paymentsToApprove: z.array(AdminPaymentItemSchema),
  recentActivity: z.array(DashboardActivityItemSchema),
});
export type AdminDashboard = z.infer<typeof AdminDashboardSchema>;

// ---------------------------------------------------------------- Announcements (9d)
export const AnnouncementItemSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(ANNOUNCEMENT_TYPES),
  isPinned: z.boolean(),
  originalLang: z.enum(LANGUAGES),
  title: z.string(),
  body: z.string(),
  language: z.enum(LANGUAGES),
  fallbackUsed: z.boolean(),
  availableLanguages: z.array(z.enum(LANGUAGES)),
  summary: z.array(z.string()),
  aiStatus: z.enum(AI_STATUSES),
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
});
export type AnnouncementItem = z.infer<typeof AnnouncementItemSchema>;

export const AnnouncementPreviewSchema = z.object({
  preview: z.boolean(),
  originalLang: z.enum(LANGUAGES),
  titleAm: z.string().nullable(),
  titleOm: z.string().nullable(),
  titleEn: z.string().nullable(),
  bodyAm: z.string().nullable(),
  bodyOm: z.string().nullable(),
  bodyEn: z.string().nullable(),
  summaryAm: z.array(z.string()),
  summaryOm: z.array(z.string()),
  summaryEn: z.array(z.string()),
  aiStatus: z.enum(AI_STATUSES),
});
export type AnnouncementPreview = z.infer<typeof AnnouncementPreviewSchema>;

export const AnnouncementReadStatsSchema = z.object({
  totalResidents: z.number().int(),
  readCount: z.number().int(),
  unreadCount: z.number().int(),
  readPercentage: z.number(),
});
export type AnnouncementReadStats = z.infer<typeof AnnouncementReadStatsSchema>;

// ---------------------------------------------------------------- Maintenance Reports (9e)
export const ReportReporterSchema = z.object({
  fullName: z.string(),
  phoneNumber: z.string().nullable().optional(),
});

export const ReportReplyItemSchema = z
  .object({
    id: z.string().min(1).optional(),
    message: z.string().optional(),
    body: z.string().optional(),
    isAdminResponse: z.boolean().optional(),
    createdAt: z.string().optional(),
    author: z
      .object({
        fullName: z.string().optional(),
        roles: z.array(z.string()).optional(),
      })
      .nullable()
      .optional(),
  })
  .passthrough();
export type ReportReplyItem = z.infer<typeof ReportReplyItemSchema>;

export const AdminReportItemSchema = z.object({
  id: z.string().min(1),
  reporterId: z.string().min(1).optional(),
  unitId: z.string().min(1).nullable().optional(),
  title: z.string(),
  description: z.string(),
  photoUrl: z.string().nullable().optional(),
  originalLang: z.enum(LANGUAGES),
  category: z.enum(REPORT_CATEGORIES),
  priority: z.enum(REPORT_PRIORITIES),
  status: z.enum(REPORT_STATUSES),
  assignedToId: z.string().min(1).nullable().optional(),
  resolutionNotes: z.string().nullable().optional(),
  resolvedAt: z.string().nullable().optional(),
  aiStatus: z.enum(AI_STATUSES),
  aiCategory: z.enum(REPORT_CATEGORIES).nullable().optional(),
  aiPriority: z.enum(REPORT_PRIORITIES).nullable().optional(),
  aiConfidence: z.number().nullable().optional(),
  aiReason: z.string().nullable().optional(),
  aiSuggestion: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  reporter: ReportReporterSchema.nullable().optional(),
});
export type AdminReportItem = z.infer<typeof AdminReportItemSchema>;

export const AdminReportDetailSchema = AdminReportItemSchema.extend({
  responses: z.array(ReportReplyItemSchema).optional(),
});
export type AdminReportDetail = z.infer<typeof AdminReportDetailSchema>;

// ---------------------------------------------------------------- Equb (9h)
export const AdminEqubItemSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  status: z.enum(EQUB_STATUSES),
  contributionAmount: z.string(),
  cycleDays: z.number().int(),
  maxMembers: z.number().int(),
  currentRound: z.number().int(),
  memberCount: z.number().int(),
});
export type AdminEqubItem = z.infer<typeof AdminEqubItemSchema>;

export const CreateEqubResponseSchema = z.object({
  id: z.string().min(1),
  status: z.enum(EQUB_STATUSES).optional(),
  name: z.string().optional(),
  nameEn: z.string().optional(),
});
export type CreateEqubResponse = z.infer<typeof CreateEqubResponseSchema>;

export const EqubJoinRequestUserSchema = z.object({
  id: z.string().min(1),
  fullName: z.string(),
  phoneNumber: z.string(),
});

export const EqubJoinRequestItemSchema = z.object({
  id: z.string().min(1),
  equbId: z.string().min(1),
  userId: z.string().min(1),
  status: z.enum(EQUB_MEMBER_STATUSES),
  requestedAt: z.string(),
  decidedAt: z.string().nullable().optional(),
  decidedById: z.string().min(1).nullable().optional(),
  joinedAt: z.string().nullable().optional(),
  leftAt: z.string().nullable().optional(),
  wonRound: z.number().int().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  user: EqubJoinRequestUserSchema,
});
export type EqubJoinRequestItem = z.infer<typeof EqubJoinRequestItemSchema>;

export const ApproveEqubMemberResponseSchema = z.object({
  id: z.string().min(1),
  equbId: z.string().min(1).optional(),
  userId: z.string().min(1).optional(),
  status: z.enum(EQUB_MEMBER_STATUSES),
});
export type ApproveEqubMemberResponse = z.infer<typeof ApproveEqubMemberResponseSchema>;

export const DrawEqubWinnerResponseSchema = z.object({
  roundNo: z.number().int(),
  winnerId: z.string().min(1),
  winnerName: z.string(),
  payoutAmount: z.string(),
  message: z.string(),
});
export type DrawEqubWinnerResponse = z.infer<typeof DrawEqubWinnerResponseSchema>;

export const CloseEqubResponseSchema = z.object({
  id: z.string().min(1),
  status: z.enum(EQUB_STATUSES).optional(),
});
export type CloseEqubResponse = z.infer<typeof CloseEqubResponseSchema>;

// ---------------------------------------------------------------- Iddir & Claims (9g)
export const AdminIddirItemSchema = z.object({
  id: z.string().min(1),
  leaderId: z.string().min(1).nullable().optional(),
  name: z.string(),
  description: z.string().nullable().optional(),
  monthlyContribution: z.string(),
  status: z.enum(IDDIR_STATUSES),
  startedAt: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  _count: z.object({
    members: z.number().int(),
  }),
});
export type AdminIddirItem = z.infer<typeof AdminIddirItemSchema>;

export const CreateIddirResponseSchema = z.object({
  id: z.string().min(1),
  name: z.string().optional(),
  status: z.enum(IDDIR_STATUSES).optional(),
});
export type CreateIddirResponse = z.infer<typeof CreateIddirResponseSchema>;

export const IddirJoinRequestUserSchema = z.object({
  id: z.string().min(1).optional(),
  fullName: z.string(),
  phoneNumber: z.string(),
});

export const IddirJoinRequestItemSchema = z.object({
  id: z.string().min(1),
  iddirId: z.string().min(1),
  userId: z.string().min(1),
  status: z.enum(IDDIR_MEMBER_STATUSES),
  requestedAt: z.string(),
  decidedAt: z.string().nullable().optional(),
  decidedById: z.string().min(1).nullable().optional(),
  joinedAt: z.string().nullable().optional(),
  leftAt: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  user: IddirJoinRequestUserSchema,
});
export type IddirJoinRequestItem = z.infer<typeof IddirJoinRequestItemSchema>;

export const ApproveIddirMemberResponseSchema = z.object({
  id: z.string().min(1),
  iddirId: z.string().min(1).optional(),
  userId: z.string().min(1).optional(),
  status: z.enum(IDDIR_MEMBER_STATUSES),
});
export type ApproveIddirMemberResponse = z.infer<typeof ApproveIddirMemberResponseSchema>;

export const GenerateDuesResponseSchema = z.object({
  message: z.string(),
  batchId: z.string().min(1),
});
export type GenerateDuesResponse = z.infer<typeof GenerateDuesResponseSchema>;

export const IddirClaimantSchema = z.object({
  fullName: z.string(),
  phoneNumber: z.string().nullable().optional(),
});

export const IddirClaimItemSchema = z.object({
  id: z.string().min(1),
  iddirId: z.string().min(1),
  claimantId: z.string().min(1),
  type: z.enum(IDDIR_CLAIM_TYPES),
  reason: z.string(),
  description: z.string().nullable().optional(),
  documentUrl: z.string().nullable().optional(),
  amountRequested: z.string(),
  amountApproved: z.string().nullable().optional(),
  status: z.enum(IDDIR_CLAIM_STATUSES),
  decidedById: z.string().min(1).nullable().optional(),
  decidedAt: z.string().nullable().optional(),
  adminNote: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  claimant: IddirClaimantSchema.nullable().optional(),
});
export type IddirClaimItem = z.infer<typeof IddirClaimItemSchema>;

// ---------------------------------------------------------------- Blocks & Units (9f)
export const AdminBlockItemSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  floors: z.number().int().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  _count: z.object({
    units: z.number().int(),
  }),
});
export type AdminBlockItem = z.infer<typeof AdminBlockItemSchema>;

export const CreateBlockResponseSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  floors: z.number().int().nullable().optional(),
});
export type CreateBlockResponse = z.infer<typeof CreateBlockResponseSchema>;

export const AdminUnitItemSchema = z.object({
  id: z.string().min(1),
  blockId: z.string().min(1),
  floorNo: z.number().int(),
  unitNo: z.string(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
  block: z
    .object({
      name: z.string(),
    })
    .optional(),
});
export type AdminUnitItem = z.infer<typeof AdminUnitItemSchema>;

export const CreateUnitResponseSchema = z.object({
  id: z.string().min(1),
  blockId: z.string().min(1),
  floorNo: z.number().int(),
  unitNo: z.string(),
});
export type CreateUnitResponse = z.infer<typeof CreateUnitResponseSchema>;

// ---------------------------------------------------------------- Community (9i)
export const RoomListingItemSchema = z.object({
  id: z.string().min(1),
  posterId: z.string().min(1).optional(),
  model: z.enum(ROOM_MODELS),
  price: z.string(),
  originalLang: z.enum(LANGUAGES),
  titleAm: z.string().nullable().optional(),
  titleOm: z.string().nullable().optional(),
  titleEn: z.string().nullable().optional(),
  descriptionAm: z.string().nullable().optional(),
  descriptionOm: z.string().nullable().optional(),
  descriptionEn: z.string().nullable().optional(),
  blockName: z.string().nullable().optional(),
  floorNo: z.number().int().nullable().optional(),
  photos: z.array(z.string()).optional(),
  contactPhone: z.string(),
  status: z.enum(ROOM_LISTING_STATUSES),
  expiresAt: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type RoomListingItem = z.infer<typeof RoomListingItemSchema>;

export const LostFoundReporterSchema = z.object({
  fullName: z.string(),
});

export const LostFoundItemSchema = z.object({
  id: z.string().min(1),
  type: z.enum(LOST_FOUND_TYPES),
  reporterId: z.string().min(1).optional(),
  category: z.enum(LOST_FOUND_CATEGORIES),
  originalLang: z.enum(LANGUAGES),
  titleAm: z.string().nullable().optional(),
  titleOm: z.string().nullable().optional(),
  titleEn: z.string().nullable().optional(),
  descriptionAm: z.string().nullable().optional(),
  descriptionOm: z.string().nullable().optional(),
  descriptionEn: z.string().nullable().optional(),
  photoUrl: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  dateLostFound: z.string(),
  status: z.enum(LOST_FOUND_STATUSES),
  claimedById: z.string().min(1).nullable().optional(),
  claimedBy: z
    .object({
      id: z.string().min(1).optional(),
      fullName: z.string(),
    })
    .nullable()
    .optional(),
  claimVerified: z.boolean().optional(),
  verifiedById: z.string().min(1).nullable().optional(),
  proofNote: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  reporter: LostFoundReporterSchema.nullable().optional(),
});
export type LostFoundItem = z.infer<typeof LostFoundItemSchema>;

export const CreatePromotionResponseSchema = z.object({
  id: z.string().min(1),
  businessName: z.string().optional(),
  status: z.enum(PROMOTION_STATUSES).optional(),
  paymentStatus: z.enum(PROMOTION_PAYMENT_STATUSES).optional(),
});
export type CreatePromotionResponse = z.infer<typeof CreatePromotionResponseSchema>;

export const AdminPromotionItemSchema = z.object({
  id: z.string().min(1),
  scope: z.enum(PROMOTION_SCOPES).optional(),
  businessName: z.string().optional(),
  contactPerson: z.string().nullable().optional(),
  contactPhone: z.string().optional(),
  category: z.enum(PROMOTION_CATEGORIES),
  originalLang: z.enum(LANGUAGES),
  titleAm: z.string().nullable().optional(),
  titleOm: z.string().nullable().optional(),
  titleEn: z.string().nullable().optional(),
  descriptionAm: z.string().nullable().optional(),
  descriptionOm: z.string().nullable().optional(),
  descriptionEn: z.string().nullable().optional(),
  price: z.string(),
  currency: z.string().optional(),
  paymentStatus: z.enum(PROMOTION_PAYMENT_STATUSES).optional(),
  status: z.enum(PROMOTION_STATUSES),
  rejectionReason: z.string().nullable().optional(),
  publishedAt: z.string().nullable().optional(),
  expiresAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
});
export type AdminPromotionItem = z.infer<typeof AdminPromotionItemSchema>;

// ---------------------------------------------------------------- Notifications (Step 13)
export const NotificationItemSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  payload: z.unknown().optional(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type NotificationItem = z.infer<typeof NotificationItemSchema>;

export const NotificationUnreadCountSchema = z.object({
  unread: z.number().int().min(0),
});
export type NotificationUnreadCount = z.infer<typeof NotificationUnreadCountSchema>;

export const MarkAllNotificationsReadResponseSchema = z.object({
  markedRead: z.number().int().min(0),
});
export type MarkAllNotificationsReadResponse = z.infer<
  typeof MarkAllNotificationsReadResponseSchema
>;
