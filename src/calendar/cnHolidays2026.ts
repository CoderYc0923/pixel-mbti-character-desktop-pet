/** 2026 CN statutory holiday rest days (国办发明电〔2025〕7号). */
export const CN_HOLIDAYS_2026 = new Set<string>([
  // 元旦
  "2026-01-01",
  "2026-01-02",
  "2026-01-03",
  // 春节
  "2026-02-15",
  "2026-02-16",
  "2026-02-17",
  "2026-02-18",
  "2026-02-19",
  "2026-02-20",
  "2026-02-21",
  "2026-02-22",
  "2026-02-23",
  // 清明节
  "2026-04-04",
  "2026-04-05",
  "2026-04-06",
  // 劳动节
  "2026-05-01",
  "2026-05-02",
  "2026-05-03",
  "2026-05-04",
  "2026-05-05",
  // 端午节
  "2026-06-19",
  "2026-06-20",
  "2026-06-21",
  // 中秋节
  "2026-09-25",
  "2026-09-26",
  "2026-09-27",
  // 国庆节
  "2026-10-01",
  "2026-10-02",
  "2026-10-03",
  "2026-10-04",
  "2026-10-05",
  "2026-10-06",
  "2026-10-07",
]);

/** 2026 CN makeup workdays (调休上班) on weekends. */
export const MAKEUP_WORKDAYS_2026 = new Set<string>([
  "2026-02-14",
  "2026-02-28",
  "2026-05-09",
  "2026-09-20",
  "2026-10-10",
]);

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isCnHolidayDate(iso: string): boolean {
  return CN_HOLIDAYS_2026.has(iso);
}

export function isCnHoliday(date: Date): boolean {
  return isCnHolidayDate(formatLocalDate(date));
}

export function isCnMakeupWorkday(date: Date): boolean {
  return MAKEUP_WORKDAYS_2026.has(formatLocalDate(date));
}
