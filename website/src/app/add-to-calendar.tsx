"use client";

import { useState } from "react";

function compact(ms: number) {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function icsText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

/** Lets a visitor save an event to Google Calendar or to the calendar app on their phone or computer. */
export default function AddToCalendar({ title, startsAt, endsAt, location, details, url }: { title: string; startsAt: number; endsAt?: number; location?: string; details?: string; url?: string }) {
  const [note, setNote] = useState("");
  const end = endsAt && endsAt > startsAt ? endsAt : startsAt + 3 * 3600_000;
  const text = encodeURIComponent(title);
  const dates = `${compact(startsAt)}/${compact(end)}`;
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${dates}${location ? `&location=${encodeURIComponent(location)}` : ""}${url || details ? `&details=${encodeURIComponent([details, url].filter(Boolean).join("\n\n"))}` : ""}`;

  const download = () => {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//The Gathering & Co.//Events//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${compact(startsAt)}-${encodeURIComponent(title).slice(0, 48)}@thegatheringandco.online`,
      `DTSTAMP:${compact(Date.now())}`,
      `DTSTART:${compact(startsAt)}`,
      `DTEND:${compact(end)}`,
      `SUMMARY:${icsText(title)}`,
      location ? `LOCATION:${icsText(location)}` : "",
      details ? `DESCRIPTION:${icsText(details)}` : "",
      url ? `URL:${url}` : "",
      "END:VEVENT",
      "END:VCALENDAR",
    ].filter(Boolean);
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = `${title.replace(/[^a-z0-9]+/gi, "-").toLowerCase().replace(/^-|-$/g, "").slice(0, 60) || "event"}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(href);
    setNote("Calendar file downloaded.");
  };

  return <div className="cms-event-calendar">
    <span className="eyebrow">Save the date</span>
    <a className="text-link" href={google} target="_blank" rel="noopener noreferrer">Google Calendar</a>
    <button type="button" className="text-link" onClick={download}>Apple or Outlook calendar</button>
    {note && <span role="status" className="cms-muted">{note}</span>}
  </div>;
}
