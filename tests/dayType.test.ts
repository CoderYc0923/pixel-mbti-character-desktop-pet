import { describe, it, expect } from "vitest";
import { isCnHoliday, getDayType } from "../src/calendar/dayType";

function localDate(iso: string, hour = 12): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, hour, 0, 0);
}

describe("isCnHoliday", () => {
  it("returns true for 2026 National Day (2026-10-01)", () => {
    expect(isCnHoliday(localDate("2026-10-01"))).toBe(true);
  });

  it("returns false for a regular workday", () => {
    expect(isCnHoliday(localDate("2026-10-08"))).toBe(false);
  });
});

describe("getDayType", () => {
  it("returns holiday for 2026 National Day (2026-10-01)", () => {
    expect(getDayType(localDate("2026-10-01"))).toBe("holiday");
  });

  it("returns holiday for a Saturday", () => {
    expect(getDayType(localDate("2026-10-03"))).toBe("holiday");
  });

  it("returns workday for a weekday outside holidays", () => {
    expect(getDayType(localDate("2026-10-08"))).toBe("workday");
  });

  it("returns workday for 2026-02-14 (CN makeup Saturday)", () => {
    expect(getDayType(localDate("2026-02-14"))).toBe("workday");
  });

  it("returns workday for 2026-10-10 (CN makeup Saturday)", () => {
    expect(getDayType(localDate("2026-10-10"))).toBe("workday");
  });
});
