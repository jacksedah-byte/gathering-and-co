"use client";

/**
 * Staff visits and analytics. When someone signs in to the CMS, this browser is
 * marked so the visit counter skips it. The account menu lets them count their
 * visits again (or stop counting them) at any time.
 */
const KEY = "gathering-co-staff-visits";
export type StaffChoice = "exclude" | "count" | null;

export function readStaffChoice(): StaffChoice {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "exclude" || value === "count" ? value : null;
  } catch {
    return null;
  }
}

export function writeStaffChoice(choice: "exclude" | "count") {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // Storage can be blocked; visits are then counted as normal.
  }
}

/** True when this browser should not be counted in the analytics. */
export function staffVisitExcluded() {
  return readStaffChoice() === "exclude";
}
