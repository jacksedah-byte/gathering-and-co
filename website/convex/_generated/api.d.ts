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
import type * as contentUpdates from "../contentUpdates.js";
import type * as crm from "../crm.js";
import type * as crons from "../crons.js";
import type * as email from "../email.js";
import type * as emailLog from "../emailLog.js";
import type * as events from "../events.js";
import type * as formDefaults from "../formDefaults.js";
import type * as forms from "../forms.js";
import type * as http from "../http.js";
import type * as lib from "../lib.js";
import type * as messages from "../messages.js";
import type * as newsletter from "../newsletter.js";
import type * as notify from "../notify.js";
import type * as payments from "../payments.js";
import type * as people from "../people.js";
import type * as positioning from "../positioning.js";
import type * as roles from "../roles.js";
import type * as search from "../search.js";
import type * as sectionSeeds from "../sectionSeeds.js";
import type * as seo from "../seo.js";
import type * as site from "../site.js";
import type * as siteContent from "../siteContent.js";
import type * as siteDefaults from "../siteDefaults.js";
import type * as siteRoutes from "../siteRoutes.js";
import type * as system from "../system.js";
import type * as tgc from "../tgc.js";
import type * as tgcHandlers from "../tgcHandlers.js";
import type * as workbench from "../workbench.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  cms: typeof cms;
  collections: typeof collections;
  content: typeof content;
  contentUpdates: typeof contentUpdates;
  crm: typeof crm;
  crons: typeof crons;
  email: typeof email;
  emailLog: typeof emailLog;
  events: typeof events;
  formDefaults: typeof formDefaults;
  forms: typeof forms;
  http: typeof http;
  lib: typeof lib;
  messages: typeof messages;
  newsletter: typeof newsletter;
  notify: typeof notify;
  payments: typeof payments;
  people: typeof people;
  positioning: typeof positioning;
  roles: typeof roles;
  search: typeof search;
  sectionSeeds: typeof sectionSeeds;
  seo: typeof seo;
  site: typeof site;
  siteContent: typeof siteContent;
  siteDefaults: typeof siteDefaults;
  siteRoutes: typeof siteRoutes;
  system: typeof system;
  tgc: typeof tgc;
  tgcHandlers: typeof tgcHandlers;
  workbench: typeof workbench;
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
