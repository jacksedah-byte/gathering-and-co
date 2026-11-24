/** Shared helpers for the CMS wording marks (**bold**, *italic*, ^^larger^^, ==highlight==, [links](…)). */

/** Tidies what the buttons can leave behind: doubled marks such as ****. */
export function normaliseMarks(text: string) {
  return text
    .replace(/\*{4,}/g, "**")
    .replace(/\^{4,}/g, "^^^")
    .replace(/={3,}/g, "==");
}

/** Drops any mark left without a partner, so visitors never see a stray * or ^^. */
export function dropStrayMarks(text: string) {
  return text.replace(/\*+|\^{2,}|={2}/g, "");
}

/** CMS wording without its marks, for page titles, alt text and search descriptions. */
export function plainText(text: unknown): string {
  if (typeof text !== "string") return "";
  return dropStrayMarks(normaliseMarks(text).replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/__([^_]+?)__/g, "$1"));
}
