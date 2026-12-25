"use client";

import { useEffect } from "react";
import { CONSENT_EVENT, readConsent } from "./consent";

const CHATWOOT_BASE_URL = "https://app.chatwoot.com";
const CHATWOOT_WEBSITE_TOKEN = "xQeiY2MYVpHjYtdWda1Kk6b1";
export const CHAT_STATE_EVENT = "tgc-chat-state";

type ChatwootApi = { toggle: (state?: "open" | "close") => void; toggleBubbleVisibility?: (v: "show" | "hide") => void };
type ChatWindow = Window & { $chatwoot?: ChatwootApi; chatwootSDK?: { run: (o: Record<string, unknown>) => void }; chatwootSettings?: Record<string, unknown>; __tgcChat?: { loading: boolean; ready: boolean; openWhenReady: boolean } };

function state(w: ChatWindow) {
  return (w.__tgcChat ??= { loading: false, ready: false, openWhenReady: false });
}

const blockedPath = () => /^\/(admin|sign-in|callback)(\/|$)/.test(window.location.pathname);

/** Loads the Chatwoot box (its own round button stays hidden; ours in the contact dock opens it). */
export function loadChat(openWhenReady = false) {
  if (typeof window === "undefined" || blockedPath()) return;
  const w = window as ChatWindow;
  const s = state(w);
  if (s.ready) { if (openWhenReady) w.$chatwoot?.toggle("open"); return; }
  if (openWhenReady) s.openWhenReady = true;
  if (s.loading) return;
  s.loading = true;
  w.chatwootSettings = { hideMessageBubble: true, position: "right", type: "standard", launcherTitle: "Chat with us" };
  const g = document.createElement("script");
  g.src = `${CHATWOOT_BASE_URL}/packs/js/sdk.js`;
  g.async = true;
  g.onload = () => w.chatwootSDK?.run({ websiteToken: CHATWOOT_WEBSITE_TOKEN, baseUrl: CHATWOOT_BASE_URL });
  g.onerror = () => { s.loading = false; };
  document.head.appendChild(g);
}

/** Opens the chat, loading it first if needed. Opening it counts as the visitor asking for it. */
export function openChat() {
  loadChat(true);
}

/**
 * Keeps the chat ready: it loads straight away for visitors who allowed chat (or when there is no
 * cookie notice), and otherwise the first time someone presses the chat button.
 */
export default function ChatwootWidget() {
  useEffect(() => {
    const w = window as ChatWindow;
    const onReady = () => {
      const s = state(w);
      s.ready = true;
      s.loading = false;
      w.$chatwoot?.toggleBubbleVisibility?.("hide");
      if (s.openWhenReady) { s.openWhenReady = false; w.$chatwoot?.toggle("open"); }
      window.dispatchEvent(new Event(CHAT_STATE_EVENT));
    };
    const onMessage = () => window.dispatchEvent(new CustomEvent(CHAT_STATE_EVENT, { detail: { unread: true } }));
    window.addEventListener("chatwoot:ready", onReady);
    window.addEventListener("chatwoot:on-message", onMessage);
    const preload = () => { const c = readConsent(); if (c?.chat) loadChat(); };
    preload();
    window.addEventListener(CONSENT_EVENT, preload);
    return () => {
      window.removeEventListener("chatwoot:ready", onReady);
      window.removeEventListener("chatwoot:on-message", onMessage);
      window.removeEventListener(CONSENT_EVENT, preload);
    };
  }, []);
  return null;
}
