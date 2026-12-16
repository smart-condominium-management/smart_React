import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

const TZ = "Africa/Addis_Ababa";

/** "1500.00" -> "1,500.00 ETB" (never uses floats internally) */
export function formatMoney(amount) {
  if (amount === null || amount === undefined) return "—";
  const n = Number(amount);
  if (Number.isNaN(n)) return String(amount);
  return `${n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ETB`;
}

/** ISO timestamp -> "10 Jan 2027, 11:30 AM" in Addis time */
export function formatDateTime(iso) {
  if (!iso) return "—";
  return dayjs(iso).tz(TZ).format("DD MMM YYYY, hh:mm A");
}

export function formatDate(iso) {
  if (!iso) return "—";
  return dayjs(iso).tz(TZ).format("DD MMM YYYY");
}

/** Truncate long text in table cells */
export function truncate(text, max = 60) {
  if (!text) return "—";
  return text.length > max ? `${text.slice(0, max)}…` : text;
}