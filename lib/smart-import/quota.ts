import "server-only";
import { randomUUID } from "node:crypto";
import { studyDayKey } from "@/lib/badges/study-day";
import { ImportCounter, SmartImport, type JobKey } from "@/models/SmartImport";
import { providerLimits } from "./config";
import { ImportError } from "./errors";
import type { Limits } from "./limits";

export const DAY = 86_400_000;
export const JOB_MS = 100_000;
const cooldown = "groq:retry";
const dailyKey = (now: Date) => "groq:day:" + now.toISOString().slice(0, 10);
const minuteKey = (now: Date) => "groq:minute:" + Math.floor(now.getTime() / 60000);

export function collision(error: unknown) {
  return !!error && typeof error === "object" && "code" in error && error.code === 11000;
}

// _id is the exclusion constraint even before secondary indexes are built.
export async function acquire(key: JobKey, deadline: Date) {
  try {
    await ImportCounter.updateOne({ _id: "active:" + key.userId,
      $or: [{ until: { $lte: new Date() } }, { until: { $exists: false } }] },
    { $set: { lease: key._id, until: deadline, expiresAt: new Date(Date.now() + DAY) } },
    { upsert: true });
  } catch (error) {
    if (!collision(error)) throw error;
    throw new ImportError("Another import is running. Finish it or try again in two minutes.", 409);
  }
}

export async function release(key: JobKey) {
  await ImportCounter.deleteOne({ _id: "active:" + key.userId, lease: key._id });
}

export function learnerKey(userId: string, now: Date, timezone?: string) {
  return "learner:" + userId + ":" + studyDayKey(now, timezone);
}

async function ensure(id: string, lifetime: number) {
  try {
    await ImportCounter.updateOne({ _id: id }, {
      $setOnInsert: { expiresAt: new Date(Date.now() + lifetime), requests: 0, reserved: 0, tokens: 0 },
    }, { upsert: true });
  } catch (error) { if (!collision(error)) throw error; }
}

async function reserveBucket(id: string, requests: number, tokens: number, amount: number, ticket: string) {
  await ensure(id, id.includes(":minute:") ? 180000 : DAY * 2);
  const result = await ImportCounter.updateOne({
    _id: id, requests: { $lt: requests }, reserved: { $lte: tokens - amount },
  }, { $inc: { requests: 1, reserved: amount }, $set: { ["pending." + ticket]: amount } });
  if (!result.matchedCount) throw new ImportError(id.includes(":minute:")
    ? "Shared minute limit reached. Try again in a minute."
    : "The shared daily limit was reached. Try again after midnight UTC.", 429);
}

/** Only a pre-dispatch failure refunds a request. Unknown usage keeps the full hold. */
export async function reserveCall(limits: Limits, amount: number, learner: string | null) {
  const now = new Date();
  const blocked = await ImportCounter.exists({ _id: cooldown, until: { $gt: now } });
  if (blocked) throw new ImportError("The provider is rate limiting requests. Try again later.", 429);
  const ticket = randomUUID();
  const buckets: string[] = [];
  async function settle(tokens: number | null, refund = false) {
    await Promise.all(buckets.map(id => ImportCounter.updateOne(
      { _id: id, ["pending." + ticket]: amount },
      { $unset: { ["pending." + ticket]: 1 }, $inc: {
        reserved: (tokens ?? amount) - amount, tokens: tokens ?? 0, requests: refund ? -1 : 0,
      } },
    )));
  }
  try {
    const { rpm, tpm } = providerLimits();
    await reserveBucket(minuteKey(now), rpm, tpm, amount, ticket);
    buckets.push(minuteKey(now));
    await reserveBucket(dailyKey(now), limits.requests, limits.tokens, amount, ticket);
    buckets.push(dailyKey(now));
    if (learner) {
      await ensure(learner, DAY * 3);
      const charged = await ImportCounter.updateOne({ _id: learner, requests: { $lt: limits.daily } }, { $inc: { requests: 1 } });
      if (!charged.matchedCount) throw new ImportError("Daily import limit reached. Try again on your next study day.", 429);
    }
  } catch (error) {
    await settle(0, true);
    throw error;
  }
  return settle;
}

export async function pauseProvider(seconds: number) {
  const until = new Date(Date.now() + seconds * 1000);
  await ImportCounter.updateOne({ _id: cooldown }, { $max: { until, expiresAt: until } }, { upsert: true });
}

export async function importMetrics() {
  const now = new Date();
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  const [day, minute, pause, totals] = await Promise.all([
    ImportCounter.findById(dailyKey(now)).select("tokens reserved requests").lean(),
    ImportCounter.findById(minuteKey(now)).select("reserved requests").lean(),
    ImportCounter.findById(cooldown).select("until").lean(),
    SmartImport.aggregate<{ attempts: number; completed: number; generated: number; failed: number }>([
      { $match: { createdAt: { $gte: start, $lte: now }, attempted: true } },
      { $group: {
        _id: null, attempts: { $sum: 1 }, generated: { $sum: "$generated" },
        completed: { $sum: { $cond: [{ $eq: ["$state", "complete"] }, 1, 0] } },
        failed: { $sum: { $cond: [{ $or: [
          { $eq: ["$state", "failed"] }, { $gt: ["$result.failed", 0] },
          { $and: [{ $in: ["$state", ["uploading", "extracting", "generating", "validating"]] }, { $lte: ["$deadline", now] }] },
        ] }, 1, 0] } },
      } },
    ]).option({ maxTimeMS: 3000 }),
  ]);
  const { rpm, tpm } = providerLimits();
  const minuteFull = minute && (minute.requests >= rpm || minute.reserved + 8000 > tpm);
  const until = Math.max(pause?.until?.getTime() ?? 0, minuteFull ? (Math.floor(+now / 60000) + 1) * 60000 : 0);
  const summary = totals[0];
  return {
    attempts: summary?.attempts ?? 0, completed: summary?.completed ?? 0,
    generated: summary?.generated ?? 0, failed: summary?.failed ?? 0,
    tokens: day?.tokens ?? 0, reserved: day?.reserved ?? 0, requests: day?.requests ?? 0,
    updatedAt: now.toISOString(), blockedUntil: until > +now ? new Date(until).toISOString() : null,
  };
}
