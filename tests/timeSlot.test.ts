import { describe, it, expect } from "vitest";
import { getTimeSlot } from "../src/calendar/timeSlot";

function at(iso: string, hour: number): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, hour, 0, 0);
}

describe("getTimeSlot", () => {
  const day = "2026-10-08";

  it.each([
    [4, "night"],
    [5, "dawn"],
    [6, "dawn"],
    [7, "morning"],
    [11, "morning"],
    [12, "afternoon"],
    [17, "afternoon"],
    [18, "evening"],
    [21, "evening"],
    [22, "night"],
    [23, "night"],
  ] as const)("hour %i → %s", (hour, slot) => {
    expect(getTimeSlot(at(day, hour))).toBe(slot);
  });
});
