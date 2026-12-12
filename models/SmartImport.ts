import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import type { Review, SaveResult, Stage } from "@/lib/smart-import/contract";

export type JobKey = { _id: string; userId: string; subjectId: string; topicId: string };
export type ImportJob = JobKey & {
  state: Stage | "review" | "saving" | "complete" | "failed" | "cancelled";
  createdAt: Date;
  expiresAt: Date;
  deadline: Date;
  review?: Review;
  error?: string;
  generated?: number;
  attempted?: boolean;
  approval?: string;
  result?: SaveResult;
  writer?: string;
  savedIds?: string[];
  skippedIds?: string[];
};

const jobSchema = new Schema<ImportJob>({
  _id: { type: String, required: true },
  userId: { type: String, required: true },
  subjectId: { type: String, required: true },
  topicId: { type: String, required: true },
  state: { type: String, required: true, enum: [
    "uploading", "extracting", "generating", "validating", "review", "saving", "complete", "failed", "cancelled",
  ] },
  expiresAt: { type: Date, required: true },
  deadline: { type: Date, required: true },
  // Validated by the generation boundary. Never assign request bodies to these fields.
  review: Schema.Types.Mixed,
  error: String,
  generated: Number,
  attempted: Boolean,
  approval: String,
  result: Schema.Types.Mixed,
  writer: String,
  savedIds: [String],
  skippedIds: [String],
}, { timestamps: true, versionKey: false, strict: "throw" });
jobSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
jobSchema.index({ userId: 1, topicId: 1, state: 1 });
jobSchema.index({ createdAt: 1, state: 1 });

type Counter = {
  _id: string;
  expiresAt: Date;
  lease?: string;
  until?: Date;
  requests: number;
  reserved: number;
  tokens: number;
  pending: Record<string, number>;
};
const counterSchema = new Schema<Counter>({
  _id: { type: String, required: true },
  expiresAt: { type: Date, required: true },
  lease: String,
  until: Date,
  requests: { type: Number, default: 0 },
  reserved: { type: Number, default: 0 },
  tokens: { type: Number, default: 0 },
  pending: Schema.Types.Mixed,
}, { timestamps: true, versionKey: false, strict: "throw" });
counterSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const SmartImport: Model<ImportJob> = mongoose.models.SmartImport ?? mongoose.model("SmartImport", jobSchema);
export const ImportCounter: Model<Counter> = mongoose.models.ImportCounter ?? mongoose.model("ImportCounter", counterSchema);
