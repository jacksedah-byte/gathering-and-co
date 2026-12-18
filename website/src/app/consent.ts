/** Cookie choices kept in this browser. Shared by the banner, the chat widget and analytics. */

export type ConsentChoice = { needed: true; analytics: boolean; chat: boolean; at: number };

const KEY = "gathering-co-consent-v1";
export const CONSENT_EVENT = "gathering-co-consent";

export function readConsent(): ConsentChoice | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<ConsentChoice>;
    if (typeof value.analytics !== "boolean" || typeof value.chat !== "boolean") return null;
    return { needed: true, analytics: value.analytics, chat: value.chat, at: Number(value.at) || Date.now() };
  } catch {
    return null;
  }
}

export function saveConsent(choice: { analytics: boolean; chat: boolean }): ConsentChoice {
  const value: ConsentChoice = { needed: true, analytics: choice.analytics, chat: choice.chat, at: Date.now() };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Storage can be blocked; the choice then lasts for this visit only.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: value }));
  return value;
}
