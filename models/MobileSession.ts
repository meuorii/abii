import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

// One record per signed-in phone, so one device can be signed out without touching the web.
const mobileSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  sessionVersion: { type: Number, required: true, min: 0 },
  expiresAt: { type: Date, required: true },
}, { timestamps: true, versionKey: false });
mobileSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "mobile_session_expiry" });
mobileSessionSchema.index({ userId: 1 }, { name: "mobile_session_user" });

export type MobileSessionDocument = InferSchemaType<typeof mobileSessionSchema>;
export const MobileSession: Model<MobileSessionDocument> =
  (mongoose.models.MobileSession as Model<MobileSessionDocument> | undefined) ?? mongoose.model<MobileSessionDocument>("MobileSession", mobileSessionSchema);
