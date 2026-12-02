import { describe, expect, it } from "vitest";
import { ageAtVisit, childVisitDetails } from "./child-details";

describe("child age on the visit date", () => {
  it.each([
    ["2024-01-31", "2024-01-31", "0 days"],
    ["2024-01-31", "2024-02-01", "1 day"],
    ["2024-01-31", "2024-02-29", "1 month"],
    ["2024-02-29", "2025-02-28", "12 months"],
    ["2022-06-15", "2024-06-14", "23 months"],
    ["2022-06-15", "2024-06-15", "2 years"],
  ])("%s to %s is %s", (birth, visit, expected) => {
    expect(ageAtVisit(birth, visit)).toBe(expected);
  });
  it("uses the Manila session date and hides absent details on older bookings", () => {
    expect(childVisitDetails("2024-06-15", null, "2026-06-14T17:00:00Z")).toContain("2 years");
    expect(childVisitDetails(null, null)).toBe("");
  });
});
