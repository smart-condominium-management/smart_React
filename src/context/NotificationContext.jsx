import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import { superApi } from "../api/super.api";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [connected] = useState(false); // Super Admin has no live socket room

  const pushNotification = useCallback((n) => {
    setNotifications((prev) => [
      {
        id: n.id || `local-${Date.now()}-${Math.random()}`,
        title: n.title || "Notification",
        message: n.message || "",
        type: n.type || "INFO",
        createdAt: n.createdAt || new Date().toISOString(),
        read: false,
      },
      ...prev,
    ]);
  }, []);

  // Load recent platform activity from audit-log + dashboard counts
  const loadPlatformActivity = useCallback(async () => {
    if (!user) return;
    try {
      const [logRes, dashRes] = await Promise.all([
        superApi.auditLog({ page: 1, limit: 10 }),
        superApi.dashboard(),
      ]);

      const logs = Array.isArray(logRes.data)
        ? logRes.data
        : logRes.data?.data || [];

      const items = logs.map((log) => ({
        id: log.id,
        title: formatActionTitle(log.action),
        message: buildLogMessage(log),
        type: log.action || "INFO",
        createdAt: log.createdAt || new Date().toISOString(),
        read: true, // historical entries are read by default
      }));

      // Add summary entries for pending counts
      const dash = dashRes.data || {};
      const pendingPromo = dash.pendingPromotions ?? 0;
      const pendingPay = dash.pendingPayments ?? dash.openPayments ?? dash.pendingCount ?? 0;

      const summaries = [];
      if (pendingPromo > 0) {
        summaries.push({
          id: "summary-promotions",
          title: `${pendingPromo} promotion${pendingPromo > 1 ? "s" : ""} awaiting review`,
          message: "Open Promotion Review to approve or reject.",
          type: "SUMMARY",
          createdAt: new Date().toISOString(),
          read: false,
        });
      }
      if (pendingPay > 0) {
        summaries.push({
          id: "summary-payments",
          title: `${pendingPay} resident payment${pendingPay > 1 ? "s" : ""} pending`,
          message: "Payments need condo admin approval.",
          type: "SUMMARY",
          createdAt: new Date().toISOString(),
          read: false,
        });
      }

      setNotifications([...summaries, ...items]);
    } catch {
      // silently ignore background errors
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    loadPlatformActivity();
    const id = setInterval(loadPlatformActivity, 60000);
    return () => clearInterval(id);
  }, [user, loadPlatformActivity]);
    // Listen for manual refresh events from pages (e.g., after approving a promotion)
  useEffect(() => {
    function handler() {
      loadPlatformActivity();
    }
    window.addEventListener("platform-activity:refresh", handler);
    return () => window.removeEventListener("platform-activity:refresh", handler);
  }, [loadPlatformActivity]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      markAllRead,
      pushNotification,
      connected,
    }),
    [notifications, unreadCount, markAllRead, pushNotification, connected]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx)
    throw new Error("useNotifications must be used inside <NotificationProvider>");
  return ctx;
}

/* ---------- Helpers ---------- */

function formatActionTitle(action) {
  switch (action) {
    case "PAYMENT_APPROVED":
      return "Payment approved";
    case "PAYMENT_REJECTED":
      return "Payment rejected";
    case "RESIDENT_VERIFIED":
      return "Resident verified";
    case "RESIDENT_REJECTED":
      return "Resident rejected";
    case "ANNOUNCEMENT_PUBLISHED":
      return "Announcement published";
    case "REPORT_STATUS_UPDATED":
      return "Report status updated";
    case "PROMOTION_APPROVED":
      return "Promotion approved";
    case "PROMOTION_REJECTED":
      return "Promotion rejected";
    case "CONDO_CREATED":
      return "Condominium registered";
    default:
      return (action || "Activity")
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
  }
}

function buildLogMessage(log) {
  const actor = log.actor?.fullName || log.actorName || "Admin";
  const target = log.entityType ? `${log.entityType}` : "";
  return `${actor} · ${target}`.trim();
}