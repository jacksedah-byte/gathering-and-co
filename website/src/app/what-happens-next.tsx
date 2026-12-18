import { Md } from "./cms-render";

export type NextStep = { title: string; body: string };

/** A short numbered block that tells a visitor what happens after they send a form or register. */
export default function WhatHappensNext({ title = "What happens next", steps, compact = false }: { title?: string; steps: NextStep[]; compact?: boolean }) {
  return <section className={compact ? "what-next what-next-compact" : "what-next"} aria-label={title}>
    <p className="eyebrow">{title}</p>
    <ol>
      {steps.map((step, index) => <li key={step.title}>
        <span className="what-next-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        <div>
          <b><Md text={step.title} /></b>
          <p><Md text={step.body} /></p>
        </div>
      </li>)}
    </ol>
  </section>;
}

export const ENQUIRY_STEPS: NextStep[] = [
  { title: "We read your message", body: "A person on our team reads every enquiry. We reply within two working days." },
  { title: "We talk it through", body: "If it looks like a fit, we suggest a short call to understand the goal, the people and the timing." },
  { title: "You get a proposal", body: "You receive a clear plan with scope, timeline and cost, and we adjust it together until it is right." },
];

export const PARTNERSHIP_STEPS: NextStep[] = [
  { title: "We read your message", body: "A person on our team reads every enquiry. We reply within two working days." },
  { title: "We talk it through", body: "We suggest a short call to match your goals with the right partnership or package." },
  { title: "You get a proposal", body: "You receive a clear partnership plan with benefits, timeline and cost, and we shape it with you." },
];

export const EVENT_STEPS: NextStep[] = [
  { title: "You register", body: "Pick your ticket and get a registration code on screen and by email." },
  { title: "We confirm your place", body: "A confirmation email arrives with your ticket, joining details and how to pay if needed." },
  { title: "Before the day", body: "We send a reminder with the time, place and what to bring." },
  { title: "On the day", body: "Show your code at the door, or use your joining link for online events." },
];

export const EXTERNAL_EVENT_STEPS: NextStep[] = [
  { title: "You register with the partner", body: "Complete registration on the partner's site. Their confirmation email holds your ticket." },
  { title: "Before the day", body: "Check this page for the time, place and contact for the day." },
  { title: "On the day", body: "Bring your ticket from the partner and arrive a little early." },
];
