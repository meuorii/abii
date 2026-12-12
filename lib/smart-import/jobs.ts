import "server-only";
import type { ClientSession } from "mongoose";
import { Subject } from "@/models/Subject";
import { Topic } from "@/models/Topic";
import { SmartImport, type ImportJob, type JobKey } from "@/models/SmartImport";
import { ImportError, publicError } from "./errors";
import { acquire, collision, DAY, JOB_MS, release } from "./quota";
import type { Stage } from "./contract";

export const active: Stage[] = ["uploading", "extracting", "generating", "validating"];
export const expired = () => new ImportError("This draft expired or is unavailable. Start another import.", 410);
export const interrupted = () => new ImportError("Processing was interrupted. Start a new import.", 408);

export async function requireDestination({ userId, subjectId, topicId }: JobKey, session?: ClientSession) {
  const subject = Subject.exists({ _id: subjectId, userId });
  const topic = Topic.exists({ _id: topicId, userId, subjectId });
  if (session) {
    subject.session(session);
    topic.session(session);
  }
  if (!await subject || !await topic) {
    throw new ImportError("This topic is no longer available to you. Return to My Subjects.", 404);
  }
}

export async function readJob(key: JobKey) {
  const job = await SmartImport.findOne({ ...key, expiresAt: { $gt: new Date() } }).lean();
  if (!job || job.state === "cancelled") throw expired();
  if (job.state === "failed") throw new ImportError(job.error ?? interrupted().message, 422);
  return job;
}

export function status(job: ImportJob) {
  if (job.result) return { result: job.result };
  if (job.state === "review" && job.review) return { review: job.review };
  if (job.state === "saving") throw new ImportError("Saving is unfinished. Retry the same selection.", 409);
  if (+job.deadline <= Date.now()) throw interrupted();
  return { stage: job.state };
}

export async function begin(key: JobKey) {
  const deadline = new Date(Date.now() + JOB_MS);
  try {
    await SmartImport.create({ ...key, attempted: true, state: "uploading", deadline, expiresAt: new Date(Date.now() + DAY) });
  } catch (error) {
    if (!collision(error)) throw error;
    throw new ImportError("This request already exists. Check its status before starting another.", 409);
  }
  try { await acquire(key, deadline); }
  catch (error) {
    await fail(key, error);
    throw error;
  }
  return deadline;
}

export async function fail(key: JobKey, error: unknown) {
  try {
    await SmartImport.updateOne({ ...key, state: { $in: active } },
      { $set: { state: "failed", error: publicError(error).message } });
  } finally {
    await release(key);
  }
}

export async function cancel(key: JobKey) {
  // A tombstone also wins against an upload that has not reached the route yet.
  try {
    await SmartImport.updateOne({ ...key, state: { $in: [...active, "review", "cancelled"] } }, {
      $set: { state: "cancelled" }, $unset: { review: 1 },
      $setOnInsert: { deadline: new Date(), expiresAt: new Date(Date.now() + DAY) },
    }, { upsert: true });
  } catch (error) {
    if (!collision(error)) throw error;
    const job = await SmartImport.findOne(key).select("state").lean();
    if (job?.state === "failed" || job?.state === "cancelled") return;
    if (job && (job.state === "review" || active.some(s => s === job.state))) {
      const changed = await SmartImport.updateOne({ ...key, state: { $in: [...active, "review"] } },
        { $set: { state: "cancelled" }, $unset: { review: 1 } });
      if (changed.matchedCount) return;
    }
    throw new ImportError("This import cannot be discarded. Check its save status.", 409);
  }
  // The running request owns the lease until it stops or times out.
}
