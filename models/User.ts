import "server-only";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";
import { BADGE_IDS } from "@/lib/badges/types";
import { isIanaStudyTimezone } from "@/lib/badges/study-day";
import { DEFAULT_NOTIFICATION_PREFERENCES, NOTIFICATION_TYPES, isValidStudyTime } from "@/lib/notifications/contracts";

const badgeIds = [...BADGE_IDS];

const userSettingsSchema = new Schema({
  targetSubjects: { type: Number, min: 1, max: 100, default: 5 },
  defaultLandingPage: { type: String, enum: ["/dashboard", "/subjects", "/review", "/progress"], default: "/dashboard" },
  subjectLayout: { type: String, enum: ["grid", "list"], default: "grid" },
  featuredBadges: {
    dashboard: { type: [{ type: String, enum: badgeIds }], default: [] , validate: { validator: (ids: string[]) => ids.length <= 3 && new Set(ids).size === ids.length, message: "Choose up to 3 different badges." } },
    progress: { type: [{ type: String, enum: badgeIds }], default: [], validate: { validator: (ids: string[]) => ids.length <= 3 && new Set(ids).size === ids.length, message: "Choose up to 3 different badges." } },
    dashboardCustomized: { type: Boolean, default: false },
    progressCustomized: { type: Boolean, default: false },
  },
  studyTimezone: { type: String, default: "UTC", validate: { validator: isIanaStudyTimezone, message: "Study timezone must be a valid IANA timezone." } },
  notifications: Object.fromEntries(NOTIFICATION_TYPES.map((type) => [type, { type: Boolean, default: DEFAULT_NOTIFICATION_PREFERENCES[type] }])),
  dailyStudyTime: { type: String, default: null, validate: { validator: (value: string | null) => value === null || isValidStudyTime(value), message: "Preferred study time must use HH:mm format." } },
}, { _id: false });

// Existing documents predate roles. Only these two BSON cases are ordinary accounts.
export const ordinaryRoleFilter = {
  $expr: { $or: [{ $eq: ["$role", "user"] }, { $eq: [{ $type: "$role" }, "missing"] }] },
};
export const activeOrdinaryAccount = { ...ordinaryRoleFilter, suspendedAt: null };

const userSchema = new Schema({
  role: { type: String, enum: ["user"], default: "user", required: true, immutable: true },
  suspendedAt: { type: Date, default: null },
  name: { type: String, required: [true, "Name is required"], trim: true, minlength: [1, "Name cannot be empty"], maxlength: [80, "Name must be 80 characters or fewer"] },
  email: { type: String, required: [true, "Email is required"], trim: true, lowercase: true, maxlength: [254, "Email must be 254 characters or fewer"], match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address"] },
  passwordHash: { type: String, required: [true, "Password hash is required"], select: false, minlength: [1, "Password hash cannot be empty"] },
  // Sign-up consent. Accounts created before it have none of these and keep working.
  ageGroup: { type: String, enum: ["13-17", "18+"] },
  guardianConfirmed: { type: Boolean },
  termsAcceptedAt: { type: Date },
  termsVersion: { type: String, maxlength: 20 },
  // Missing legacy values remain unverified; never infer verification during migration.
  emailVerifiedAt: { type: Date, default: null },
  // Internal ownership marker used only by the explicitly invoked demo seeder.
  demoSeedKey: { type: String, select: false },
  announcementDeliveryVersion: { type: Number, select: false },
  sessionVersion: { type: Number, default: 0, min: 0 },
  studyHistoryClearedAt: { type: Date, default: null, select: false },
  hintPeriod: { type: new Schema({
    day: { type: String, required: true }, timezone: { type: String, required: true },
    resetAt: { type: Date, required: true }, used: { type: Number, required: true, min: 0, max: 10 },
  }, { _id: false }), default: undefined },
  settings: { type: userSettingsSchema, default: () => ({}) },
  profileImage: { type: String, default: undefined, maxlength: 2048 },
  profileImagePublicId: { type: String, default: undefined, maxlength: 255 },
}, { timestamps: true, versionKey: false });
userSchema.index({ email: 1 }, { unique: true, name: "user_email_unique" });
userSchema.index({ emailVerifiedAt: 1, _id: 1 }, { name: "verified_users_cursor" });

// Replace a cached development model if it predates settings or the profile image fields.
// Without this, Mongoose strict mode silently drops profileImage / profileImagePublicId on update.
{
  const cached = mongoose.models.User;
  if (
    cached &&
    (!cached.schema.path("hintPeriod") || !cached.schema.path("termsVersion") || !cached.schema.path("role") || cached.schema.path("adminMutationVersion") || !cached.schema.path("settings") ||
      !cached.schema.path("profileImage") ||
      !cached.schema.path("profileImagePublicId") ||
      !cached.schema.path("emailVerifiedAt") ||
      !cached.schema.path("demoSeedKey") ||
      !cached.schema.path("sessionVersion") || !cached.schema.path("announcementDeliveryVersion") ||
      !cached.schema.path("studyHistoryClearedAt") ||
      !(cached.schema.path("settings") as unknown as { schema?: { path: (name: string) => unknown } }).schema?.path("featuredBadges") ||
      !(cached.schema.path("settings") as unknown as { schema?: { path: (name: string) => unknown } }).schema?.path("featuredBadges.dashboardCustomized") ||
      !(cached.schema.path("settings") as unknown as { schema?: { path: (name: string) => unknown } }).schema?.path("studyTimezone") ||
      !(cached.schema.path("settings") as unknown as { schema?: { path: (name: string) => unknown } }).schema?.path("notifications") ||
      !(cached.schema.path("settings") as unknown as { schema?: { path: (name: string) => unknown } }).schema?.path("dailyStudyTime") ||
      !cached.schema.indexes().some(([keys]) => keys.emailVerifiedAt === 1 && keys._id === 1))
  ) {
    mongoose.deleteModel("User");
  }
}

export type UserDocument = InferSchemaType<typeof userSchema>;
export const User: Model<UserDocument> = (mongoose.models.User as Model<UserDocument> | undefined) ?? mongoose.model<UserDocument>("User", userSchema);
