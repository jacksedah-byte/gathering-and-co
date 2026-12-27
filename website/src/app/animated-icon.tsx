"use client";

/**
 * Animated icons (react-useanimations). Each icon is its own small module, so only the ones listed
 * here are bundled. Icons follow the text colour and stay still for people who prefer less motion.
 *
 * Use <AnimatedIcon name="mail" /> for an icon that animates when it is pointed at, or
 * <IconTrigger> to make a whole link or button play the icon when it is hovered or focused.
 */

import UseAnimations, { type Interaction } from "react-useanimations";
import type { ReactElement } from "react";
import activity from "react-useanimations/lib/activity";
import award from "react-useanimations/lib/award";
import barChart from "react-useanimations/lib/barChart";
import bookOpen from "react-useanimations/lib/bookOpen";
import briefcase from "react-useanimations/lib/briefcase";
import calendar from "react-useanimations/lib/calendar";
import camera from "react-useanimations/lib/camera";
import checkCircle from "react-useanimations/lib/checkCircle";
import clipboard from "react-useanimations/lib/clipboard";
import clock from "react-useanimations/lib/clock";
import columns from "react-useanimations/lib/columns";
import cornerUpRight from "react-useanimations/lib/cornerUpRight";
import download from "react-useanimations/lib/download";
import edit from "react-useanimations/lib/edit";
import externalLink from "react-useanimations/lib/externalLink";
import facebook from "react-useanimations/lib/facebook";
import fileText from "react-useanimations/lib/fileText";
import folder from "react-useanimations/lib/folder";
import globe from "react-useanimations/lib/globe";
import grid from "react-useanimations/lib/grid";
import help from "react-useanimations/lib/help";
import home from "react-useanimations/lib/home";
import image from "react-useanimations/lib/image";
import inbox from "react-useanimations/lib/inbox";
import instagram from "react-useanimations/lib/instagram";
import layers from "react-useanimations/lib/layers";
import layout from "react-useanimations/lib/layout";
import link from "react-useanimations/lib/link";
import linkedin from "react-useanimations/lib/linkedin";
import loading2 from "react-useanimations/lib/loading2";
import lock from "react-useanimations/lib/lock";
import mail from "react-useanimations/lib/mail";
import mapPin from "react-useanimations/lib/mapPin";
import messageCircle from "react-useanimations/lib/messageCircle";
import messageSquare from "react-useanimations/lib/messageSquare";
import microphone from "react-useanimations/lib/microphone";
import microphone2 from "react-useanimations/lib/microphone2";
import packageIcon from "react-useanimations/lib/package";
import penTool from "react-useanimations/lib/penTool";
import phone from "react-useanimations/lib/phone";
import rss from "react-useanimations/lib/rss";
import send from "react-useanimations/lib/send";
import settings from "react-useanimations/lib/settings";
import shield from "react-useanimations/lib/shield";
import star from "react-useanimations/lib/star";
import trash2 from "react-useanimations/lib/trash2";
import twitterX from "react-useanimations/lib/twitterX";
import user from "react-useanimations/lib/user";
import users from "react-useanimations/lib/users";
import youtube from "react-useanimations/lib/youtube";
import zap from "react-useanimations/lib/zap";

export const ICONS = {
  activity, award, barChart, bookOpen, briefcase, calendar, camera, checkCircle, clipboard, clock, columns,
  cornerUpRight, download, edit, externalLink, facebook, fileText, folder, globe, grid, help, home, image, inbox,
  instagram, layers, layout, link, linkedin, loading2, lock, mail, mapPin, messageCircle, messageSquare,
  microphone, microphone2, package: packageIcon, penTool, phone, rss, send, settings, shield, star, trash2,
  twitterX, user, users, youtube, zap,
};
export type IconName = keyof typeof ICONS;

export function AnimatedIcon({ name, size = 20, interaction, className, label }: { name: IconName; size?: number | string; interaction?: Interaction; className?: string; label?: string }) {
  return (
    <UseAnimations
      animation={ICONS[name]}
      size={size}
      interaction={interaction}
      className={className}
      {...(label ? { "aria-label": label, role: "img" } : { "aria-hidden": true })}
    />
  );
}

type EventHandlers = Record<string, ((event: never) => void) | undefined>;

/** Merges the icon's hover/focus/click handlers with your own on the element you render. */
function merge(mine: EventHandlers, theirs: EventHandlers) {
  const out: EventHandlers = { ...theirs };
  for (const [key, fn] of Object.entries(mine)) {
    const other = theirs[key];
    out[key] = other ? (event: never) => { (other as (e: never) => void)(event); (fn as (e: never) => void)?.(event); } : fn;
  }
  return out;
}

/**
 * Plays the icon when the whole element (a link, a button, a nav item) is hovered or focused.
 * `children` receives the props to spread on that element and the icon to place inside it.
 */
export function IconTrigger({ name, size = 20, interaction = "hover-replay", handlers = {}, children }: {
  name: IconName;
  size?: number | string;
  interaction?: Interaction;
  handlers?: EventHandlers;
  children: (props: EventHandlers, icon: ReactElement) => ReactElement;
}) {
  return (
    <UseAnimations
      animation={ICONS[name]}
      size={size}
      interaction={interaction}
      render={(eventProps, animationProps) => children(merge(eventProps as unknown as EventHandlers, handlers), <span {...animationProps} aria-hidden="true" />)}
    />
  );
}

/** Picks the icon for a social network from its label or address. */
export function socialIcon(label: string, href = ""): IconName {
  const s = `${label} ${href}`.toLowerCase();
  if (s.includes("instagram")) return "instagram";
  if (s.includes("linkedin")) return "linkedin";
  if (s.includes("facebook")) return "facebook";
  if (s.includes("youtube")) return "youtube";
  if (/\bx\b|twitter|x\.com/.test(s)) return "twitterX";
  if (s.includes("whatsapp")) return "messageCircle";
  if (s.includes("mail")) return "mail";
  return "globe";
}
