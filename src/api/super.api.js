import { api } from "./axios";

export const superApi = {
  // Dashboard & platform
  dashboard: () => api.get("/super/dashboard"),
  revenue: () => api.get("/super/revenue"),
  auditLog: (params = {}) => api.get("/super/audit-log", { params }),

  // Condominiums
  listCondos: (params = {}) => api.get("/super/condos", { params }),
  getCondo: (id) => api.get(`/super/condos/${id}`),
  getCondoSummary: (id) => api.get(`/super/condos/${id}/summary`),
  createCondo: (payload) => api.post("/super/condos", payload),
  updateCondo: (id, payload) => api.patch(`/super/condos/${id}`, payload),
  setCondoStatus: (id, status) =>
    api.post(`/super/condos/${id}/status`, { status }),
  assignAdmin: (id, payload) => api.post(`/super/condos/${id}/admin`, payload),
  removeAdmin: (id, userId) =>
    api.delete(`/super/condos/${id}/admins/${userId}`),

  // Promotion Review
  listPromotions: (params = {}) => api.get("/super/promotions", { params }),
  reviewPromotion: (id, payload) =>
    api.post(`/super/promotions/${id}/review`, payload),
  markPromotionPaid: (id) => api.post(`/super/promotions/${id}/mark-paid`),

  // Platform-wide payments (also kept for compatibility)
  listSuperPayments: (params = {}) => api.get("/super/payments", { params }),

  // ---- Option B: dedicated Super Admin per-condo list endpoints ----
  listCondoResidents: (id, params = {}) =>
    api.get(`/super/condos/${id}/residents`, { params }),
  listCondoPayments: (id, params = {}) =>
    api.get(`/super/condos/${id}/payments`, { params }),
  listCondoEqubs: (id, params = {}) =>
    api.get(`/super/condos/${id}/equbs`, { params }),
  listCondoIddirs: (id, params = {}) =>
    api.get(`/super/condos/${id}/iddirs`, { params }),
  listCondoReports: (id, params = {}) =>
    api.get(`/super/condos/${id}/reports`, { params }),
  listCondoRooms: (id, params = {}) =>
    api.get(`/super/condos/${id}/rooms`, { params }),
  listCondoLostFound: (id, params = {}) =>
    api.get(`/super/condos/${id}/lost-found`, { params }),

  // Announcements CRUD (Super Admin)
  listSuperAnnouncements: (params = {}) =>
    api.get("/super/announcements", { params }),
  createSuperAnnouncement: (payload) =>
    api.post("/super/announcements", payload),
  updateSuperAnnouncement: (id, payload) =>
    api.patch(`/super/announcements/${id}`, payload),
  deleteSuperAnnouncement: (id) =>
    api.delete(`/super/announcements/${id}`),
  listAnnouncements: (params = {}) => api.get("/announcements", { params }),
};