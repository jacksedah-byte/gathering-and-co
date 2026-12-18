import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { formField } from "./schema";
import { BUILTIN_FIELDS, DEFAULT_FORMS, FORM_KEYS, LOCKED_BUILTINS, type FormDef, type FormKey } from "./formDefaults";
import { adminIdentity, cleanText, logActivity, saveSettingsRevision, scheduleRevalidate } from "./lib";

function isFormKey(value: string): value is FormKey {
  return (FORM_KEYS as readonly string[]).includes(value);
}

export const publicForm = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    if (!isFormKey(key)) return null;
    const row = await ctx.db.query("forms").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (!row) return DEFAULT_FORMS[key];
    const { _id, _creationTime, updatedAt, updatedBy, ...form } = row;
    void _id; void _creationTime; void updatedAt; void updatedBy;
    return form as FormDef;
  },
});

export const adminForms = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rows = await ctx.db.query("forms").collect();
    return FORM_KEYS.map((key) => {
      const row = rows.find((item) => item.key === key);
      return { key, customised: Boolean(row), updatedAt: row?.updatedAt ?? null, updatedBy: row?.updatedBy ?? null, form: (row ?? DEFAULT_FORMS[key]) as FormDef };
    });
  },
});

export const saveForm = mutation({
  args: {
    key: v.string(),
    title: v.string(),
    intro: v.optional(v.string()),
    submitLabel: v.string(),
    successTitle: v.string(),
    successMessage: v.string(),
    consentText: v.string(),
    fields: v.array(formField),
    autoReplyEnabled: v.optional(v.boolean()),
    autoReplySubject: v.optional(v.string()),
    autoReplyBody: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await adminIdentity(ctx, "Editor", "forms");
    if (!isFormKey(args.key)) throw new Error("Unknown form.");
    const ids = new Set<string>();
    const fields = args.fields.slice(0, 30).map((field) => {
      const id = cleanText(field.id, 60).replace(/[^a-z0-9-]/gi, "-").toLowerCase() || `q-${ids.size + 1}`;
      if (ids.has(id)) throw new Error("Two questions share the same ID. Remove the duplicate.");
      ids.add(id);
      const builtin = field.builtin && (BUILTIN_FIELDS as readonly string[]).includes(field.builtin) ? field.builtin : undefined;
      const locked = builtin && (LOCKED_BUILTINS as readonly string[]).includes(builtin);
      const label = cleanText(field.label, 120);
      if (!label) throw new Error("Every question needs a label.");
      const options = field.type === "select" ? (field.options ?? []).map((option) => cleanText(option, 120)).filter(Boolean).slice(0, 40) : undefined;
      if (field.type === "select" && !options?.length) throw new Error(`Add at least one option to “${label}”.`);
      return {
        id,
        builtin,
        label,
        type: builtin === "email" ? ("email" as const) : builtin === "message" ? ("textarea" as const) : field.type,
        required: locked ? true : field.required,
        hidden: locked ? undefined : field.hidden || undefined,
        help: cleanText(field.help, 200) || undefined,
        placeholder: cleanText(field.placeholder, 120) || undefined,
        options,
        width: field.width === "half" ? ("half" as const) : ("full" as const),
      };
    });
    for (const builtin of LOCKED_BUILTINS) {
      if (!fields.some((field) => field.builtin === builtin)) throw new Error(`The ${builtin} question can't be removed.`);
    }
    const value = {
      key: args.key,
      title: cleanText(args.title, 80) || DEFAULT_FORMS[args.key].title,
      intro: cleanText(args.intro, 400) || undefined,
      submitLabel: cleanText(args.submitLabel, 60) || "Send",
      successTitle: cleanText(args.successTitle, 120) || DEFAULT_FORMS[args.key].successTitle,
      successMessage: cleanText(args.successMessage, 400) || DEFAULT_FORMS[args.key].successMessage,
      consentText: cleanText(args.consentText, 400) || DEFAULT_FORMS[args.key].consentText,
      fields,
      autoReplyEnabled: args.autoReplyEnabled || undefined,
      autoReplySubject: cleanText(args.autoReplySubject, 160) || undefined,
      autoReplyBody: cleanText(args.autoReplyBody, 4000) || undefined,
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    const existing = await ctx.db.query("forms").withIndex("by_key", (q) => q.eq("key", args.key)).first();
    if (existing) {
      const { _id, _creationTime, ...previous } = existing;
      void _creationTime;
      await saveSettingsRevision(ctx, `form:${args.key}`, value.title, previous, identity.email);
      await ctx.db.patch(_id, value);
    } else {
      await ctx.db.insert("forms", value);
    }
    await logActivity(ctx, identity.email, "Updated", "Form", value.title);
    await scheduleRevalidate(ctx, ["forms"]);
  },
});

export const resetForm = mutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const identity = await adminIdentity(ctx, "Editor", "forms");
    const existing = await ctx.db.query("forms").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (!existing) return;
    const { _id, _creationTime, ...previous } = existing;
    void _creationTime;
    await saveSettingsRevision(ctx, `form:${key}`, existing.title, previous, identity.email);
    await ctx.db.delete(_id);
    await logActivity(ctx, identity.email, "Reset", "Form", existing.title);
    await scheduleRevalidate(ctx, ["forms"]);
  },
});
