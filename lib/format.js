export function getMonthRange({ year, month }) {
  // month is 1-indexed
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { start, end, daysInMonth: lastDay };
}

export function dayOfMonth(date = new Date()) {
  return date.getDate();
}

export function isCurrentMonth({ year, month }) {
  const now = new Date();
  return now.getFullYear() === year && now.getMonth() + 1 === month;
}

/**
 * For partial-month math: how many days of the month have elapsed?
 * - If selected month is the current month → returns today's day
 * - If past month → returns full month length
 * - If future month → returns 0
 */
export function elapsedDaysInMonth({ year, month }) {
  const now = new Date();
  const sel = new Date(year, month - 1, 1);
  const nowMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  if (sel < nowMonth) return new Date(year, month, 0).getDate(); // past month
  if (sel > nowMonth) return 0; // future
  return now.getDate(); // current
}

export function fmtINR(n) {
  if (n == null || isNaN(n)) return "—";
  // Indian numbering: lakhs, crores
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  if (Math.abs(n) >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`;
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export function fmtPct(n, decimals = 2) {
  if (n == null || isNaN(n)) return "—";
  return `${(n * 100).toFixed(decimals)}%`;
}

export function fmtNum(n) {
  if (n == null || isNaN(n)) return "—";
  return Math.round(n).toLocaleString("en-IN");
}
