import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// 02:00 and 02:30 Nairobi time (UTC+3).
crons.daily("empty the bin after 30 days", { hourUTC: 23, minuteUTC: 0 }, internal.site.purgeExpiredBin, {});
crons.hourly("remove files uploaded but never sent", { minuteUTC: 15 }, internal.cms.purgeUnsentUploads, {});
crons.daily("apply data retention rules", { hourUTC: 23, minuteUTC: 30 }, internal.site.applyRetention, {});

// Event reminder emails whose day has come.
crons.hourly("send event reminders", { minuteUTC: 10 }, internal.events.sendDueReminders, {});

// Scheduled newsletters whose send time has come.
crons.interval("send scheduled newsletters", { minutes: 5 }, internal.newsletter.sendDueCampaigns, {});

// Check that the website is up, and email an alert when it goes down or comes back.
crons.interval("check that the website is up", { minutes: 5 }, internal.system.runUptimeCheck, {});

// Messages to the Knowledge Hub and GatherOS that are due for another try.
crons.interval("deliver to connected systems", { minutes: 5 }, internal.tgc.retryDue, {});

// One-time website content updates: each runs once, then this is a quick no-op.
crons.interval("apply one-time content updates", { minutes: 10 }, internal.contentUpdates.apply, {});

export default crons;
