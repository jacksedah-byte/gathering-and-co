/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as cms from "../cms.js";
import type * as collections from "../collections.js";
import type * as content from "../content.js";
import type * as crm from "../crm.js";
import type * as crons from "../crons.js";
import type * as email from "../email.js";
import type * as events from "../events.js";
import type * as formDefaults from "../formDefaults.js";
import type * as forms from "../forms.js";
import type * as lib from "../lib.js";
import type * as newsletter from "../newsletter.js";
import type * as notify from "../notify.js";
import type * as site from "../site.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  cms: typeof cms;
  collections: typeof collections;
  content: typeof content;
  crm: typeof crm;
  crons: typeof crons;
  email: typeof email;
  events: typeof events;
  formDefaults: typeof formDefaults;
  forms: typeof forms;
  lib: typeof lib;
  newsletter: typeof newsletter;
  notify: typeof notify;
  site: typeof site;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
