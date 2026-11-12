/**
 * The enquiry forms as they shipped. The CMS forms builder starts from these,
 * and the website falls back to them until a form has been edited.
 * Shared by Convex and Next.js, so keep it free of imports.
 */

export type FormFieldType = "text" | "email" | "tel" | "url" | "textarea" | "select" | "date" | "number" | "file";

export type FormFieldDef = {
  id: string;
  /** Maps to an enquiry column. Custom questions have no builtin and are saved as answers. */
  builtin?: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  hidden?: boolean;
  help?: string;
  placeholder?: string;
  options?: string[];
  width?: "full" | "half";
};

export type FormDef = {
  key: FormKey;
  title: string;
  intro?: string;
  submitLabel: string;
  successTitle: string;
  successMessage: string;
  consentText: string;
  fields: FormFieldDef[];
};

export const FORM_KEYS = ["project", "partnership", "collaborator", "application"] as const;
export type FormKey = (typeof FORM_KEYS)[number];

export const FORM_LABELS: Record<FormKey, string> = {
  project: "Project enquiry (Start a Project, Contact)",
  partnership: "Partnership enquiry (Partnerships)",
  collaborator: "Collaborator enquiry (Work With Us)",
  application: "Application (every opportunity's Apply page)",
};

/** Fields every form must keep, so an enquiry can always be answered. */
export const LOCKED_BUILTINS = ["name", "email", "message"] as const;

export const BUILTIN_FIELDS = ["name", "organisation", "email", "phone", "type", "location", "timeframe", "audience", "platform", "area", "portfolio", "summary", "message"] as const;

const consentText = "I agree that my information can be used to respond to this enquiry. See the privacy notice for details.";

const common = (summaryLabel: string): FormFieldDef[] => [
  { id: "name", builtin: "name", label: "Full name", type: "text", required: true, width: "half" },
  { id: "organisation", builtin: "organisation", label: "Organisation", type: "text", required: false, width: "half" },
  { id: "email", builtin: "email", label: "Work email", type: "email", required: true, width: "half" },
  { id: "phone", builtin: "phone", label: "Phone number (optional)", type: "tel", required: false, width: "half" },
  { id: "summary", builtin: "summary", label: summaryLabel, type: "text", required: false, width: "full" },
  { id: "message", builtin: "message", label: "Tell us more", type: "textarea", required: true, width: "full" },
];

function withExtra(base: FormFieldDef[], extra: FormFieldDef[]) {
  // Extra fields sit after the contact details and before the summary.
  return [...base.slice(0, 4), ...extra, ...base.slice(4)];
}

export const DEFAULT_FORMS: Record<FormKey, FormDef> = {
  project: {
    key: "project",
    title: "Project enquiry",
    submitLabel: "Send project enquiry",
    successTitle: "Thank you. Your enquiry has been received.",
    successMessage: "Your information was sent to The Gathering & Co. We'll be in touch soon.",
    consentText,
    fields: withExtra(common("Services required"), [
      {
        id: "type",
        builtin: "type",
        label: "Enquiry type",
        type: "select",
        required: true,
        width: "half",
        options: [
          "Conference or summit",
          "Corporate event",
          "Policy dialogue or institutional convening",
          "Brand experience or activation",
          "Workshop or programme",
          "Community gathering",
          "Event strategy or concept development",
          "Event production",
          "Moderator, MC or speaker booking",
          "Other",
        ],
      },
      { id: "location", builtin: "location", label: "Proposed location", type: "text", required: false, width: "half" },
      { id: "timeframe", builtin: "timeframe", label: "Preferred date or timeframe (optional)", type: "text", required: false, width: "half", placeholder: "e.g. 12 March 2027, or mid-2027" },
      { id: "audience", builtin: "audience", label: "Estimated audience", type: "text", required: false, width: "half" },
      {
        id: "budget",
        label: "Indicative budget (optional)",
        type: "select",
        required: false,
        width: "half",
        help: "A rough range helps us suggest the right scope. It does not commit you to anything.",
        options: [
          "Under KES 500,000",
          "KES 500,000 – 1.5 million",
          "KES 1.5 – 5 million",
          "KES 5 – 15 million",
          "Over KES 15 million",
          "Not sure yet",
        ],
      },
      { id: "brief", label: "Brief or supporting document (optional)", type: "file", required: false, width: "half", help: "PDF, Word, PowerPoint or Excel, up to 10 MB." },
    ]),
  },
  partnership: {
    key: "partnership",
    title: "Partnership enquiry",
    submitLabel: "Send partnership enquiry",
    successTitle: "Thank you. Your enquiry has been received.",
    successMessage: "Your information was sent to The Gathering & Co. We'll be in touch soon.",
    consentText,
    fields: withExtra(common("Proposed contribution"), [
      {
        id: "type",
        builtin: "type",
        label: "Partnership type",
        type: "select",
        required: true,
        width: "half",
        options: ["Strategic partnership", "Sponsorship", "Institutional collaboration", "Media partnership", "Community partnership", "Venue or production partnership", "Other"],
      },
      { id: "platform", builtin: "platform", label: "Platform or project of interest", type: "text", required: false, width: "half" },
    ]),
  },
  collaborator: {
    key: "collaborator",
    title: "Collaborator enquiry",
    submitLabel: "Send collaborator enquiry",
    successTitle: "Thank you. Your interest has been received.",
    successMessage: "Your information was sent to The Gathering & Co. We'll be in touch if there's a fit.",
    consentText,
    fields: withExtra(common("Experience summary"), [
      {
        id: "area",
        builtin: "area",
        label: "Professional area",
        type: "select",
        required: true,
        width: "half",
        options: ["Event production", "Programme development", "Communications", "Photography and videography", "Design and creative direction", "Partnerships", "Guest experience", "Facilitation and moderation", "Operations", "Volunteer", "Other"],
      },
      { id: "portfolio", builtin: "portfolio", label: "Portfolio or LinkedIn URL", type: "url", required: false, width: "half" },
      { id: "cv", label: "CV or portfolio file (optional)", type: "file", required: false, width: "half", help: "PDF, Word or image, up to 10 MB." },
    ]),
  },
  application: {
    key: "application",
    title: "Application",
    intro: "Tell us about yourself and why this opportunity suits you. It takes about ten minutes.",
    submitLabel: "Send application",
    successTitle: "Thank you. Your application has been received.",
    successMessage: "We read every application properly. We'll be in touch about the next steps, usually within two weeks of the closing date.",
    consentText: "I agree that The Gathering & Co. can use my information to assess this application and contact me about it. I have read the rules of engagement and the privacy notice.",
    fields: [
      { id: "name", builtin: "name", label: "Full name", type: "text", required: true, width: "half" },
      { id: "email", builtin: "email", label: "Email address", type: "email", required: true, width: "half" },
      { id: "phone", builtin: "phone", label: "Phone number", type: "tel", required: true, width: "half" },
      { id: "location", builtin: "location", label: "Where are you based?", type: "text", required: true, width: "half", placeholder: "Town or city" },
      { id: "portfolio", builtin: "portfolio", label: "LinkedIn or portfolio link (optional)", type: "url", required: false, width: "half" },
      { id: "timeframe", builtin: "timeframe", label: "When could you start?", type: "text", required: false, width: "half", placeholder: "e.g. immediately, or from March 2027" },
      {
        id: "events-experience",
        label: "Have you worked on events before?",
        type: "select",
        required: true,
        width: "half",
        options: ["Yes, professionally", "Yes, as a volunteer or student", "Not yet, but I'm keen to learn"],
      },
      {
        id: "heard-about",
        label: "How did you hear about this opportunity?",
        type: "select",
        required: false,
        width: "half",
        options: ["Our website", "LinkedIn", "Instagram or other social media", "A friend or colleague", "A university or college", "Another event", "Other"],
      },
      { id: "summary", builtin: "summary", label: "Your experience in one or two sentences", type: "text", required: true, width: "full" },
      { id: "message", builtin: "message", label: "Why are you a good fit for this opportunity?", type: "textarea", required: true, width: "full", help: "Tell us what you have done that is relevant, and what you would bring." },
      { id: "cv", label: "CV", type: "file", required: true, width: "half", help: "PDF or Word, up to 10 MB." },
      { id: "cover-letter", label: "Cover letter or samples of work (optional)", type: "file", required: false, width: "half", help: "PDF, Word or image, up to 10 MB." },
    ],
  },
};
