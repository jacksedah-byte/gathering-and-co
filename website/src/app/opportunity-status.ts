/** Whether an opportunity is still taking applications: not switched off in the CMS and not past its Apply by date (Nairobi time). */
export function applicationsOpen(data: Record<string, unknown>, now: number) {
  if (data.applicationsClosed === true) return false;
  const deadline = typeof data.deadline === "string" ? data.deadline : "";
  return !deadline || deadline >= new Date(now + 3 * 3600_000).toISOString().slice(0, 10);
}

/** The opportunity's own extra questions for applicants. */
export function applicationQuestions(data: Record<string, unknown>) {
  return Array.isArray(data.applicationQuestions) ? data.applicationQuestions.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).map((item) => item.trim()) : [];
}
