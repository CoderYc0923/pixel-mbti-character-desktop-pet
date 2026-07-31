import type { DayType } from "../app/types";
import { isCnHoliday, isCnMakeupWorkday } from "./cnHolidays2026";

function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export { isCnHoliday } from "./cnHolidays2026";

export function getDayType(date: Date): DayType {
  if (isCnMakeupWorkday(date)) {
    return "workday";
  }
  if (isWeekend(date) || isCnHoliday(date)) {
    return "holiday";
  }
  return "workday";
}
