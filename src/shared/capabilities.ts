/**
 * Single source of truth for feature/endpoint availability flags (Part A Rule 9).
 * When a flag is `false`, the UI control stays visible but disabled with the tooltip
 * "Not available yet" and makes no request. Flipping a flag to `true` enables it.
 */
export const CAPABILITIES = {
  // Confirmed on live server (Milestone 1)
  paymentsList: true,
  paymentsApprove: true,
  paymentsReject: true,
  paymentsCash: true,
  residentsList: true,
  residentsVerify: true,
  residentIdPhotos: true,
  dashboard: true,
  announcementsPreview: true,
  announcementsPublish: true,
  announcementsReadStats: true,
  reportsList: true,
  reportsDetail: true,
  reportsUpdate: true,
  reportsAssign: true,
  equbsList: true,
  equbCreate: true,
  equbJoinRequestList: true,
  equbJoinRequestApprove: true,
  equbDraw: true,
  equbClose: true,
  iddirsList: true,
  iddirCreate: true,
  iddirPendingJoinList: true,
  iddirMemberApprove: true,
  iddirGenerateDues: true,
  iddirClaimsList: true,
  iddirClaimApprove: true,
  blocksList: true,
  blocksCreate: true,
  unitsList: true,
  unitsCreate: true,
  roomsList: true,
  roomsCreate: true,
  roomsUpdateStatus: true,
  lostFoundList: true,
  lostFoundUpdateStatus: true,
  promotionsSubmit: true,
  filesUpload: true,

  // Missing or unconfirmed on live server (keep disabled with "Not available yet")
  notifications: false,
  residentCreate: false,
  residentSuspend: false,
  residentEdit: false,
  blockEditDelete: false,
  unitEditDelete: false,
  equbDetails: false,
  equbRounds: false,
  equbStart: false,
  equbCancel: false,
  equbJoinRequestReject: false,
  equbMarkPaid: false,
  iddirClaimReject: false,
  iddirMarkPaid: false,
  reportReply: false,
  staffListForAssign: false,
  lostFoundVerify: false,
  editableTranslationsBeforePublish: false,
  condoAdminAuditLog: false,
  adminPromotionsList: false,
} as const;

export type CapabilityKey = keyof typeof CAPABILITIES;

export function isCapabilityEnabled(key: CapabilityKey): boolean {
  return CAPABILITIES[key];
}
