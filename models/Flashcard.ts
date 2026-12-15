import "server-only";
import { REVIEW_TYPES } from "@/lib/subjects/flashcard-choices";
import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const flashcardSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Flashcard owner is required"],
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      ref: "Subject",
      required: [true, "Flashcard subject is required"],
    },
    topicId: { type: Schema.Types.ObjectId, ref: "Topic", required: false },
    importFingerprint: { type: String, select: false, match: /^[a-f0-9]{64}$/ },
    flashcardType: { type: String, enum: ["standard", "items"], default: "standard", required: true },
    question: {
      type: String,
      required: [true, "Question is required"],
      trim: true,
      minlength: [1, "Question cannot be empty"],
      maxlength: [2000, "Question must be 2000 characters or fewer"],
    },
    answer: {
      type: String,
      required: [true, "Answer is required"],
      trim: true,
      minlength: [1, "Answer cannot be empty"],
      maxlength: [5000, "Answer must be 5000 characters or fewer"],
    },
    choiceMode: { type: String, enum: ["automatic", "custom"] as const },
    customDistractors: { type: [String], default: undefined },
    supportedReviewTypes: { type: [String], enum: REVIEW_TYPES, default: undefined },
    explanationMode: { type: String, enum: ["guided", "after-answer"] as const },
    explanation: { type: String, trim: true, maxlength: 1000 },
    hint: {
      type: String,
      trim: true,
      maxlength: [1000, "Hint must be 1000 characters or fewer"],
      default: undefined,
    },
  },
  { timestamps: true, versionKey: false },
);

flashcardSchema.index(
  { userId: 1, subjectId: 1 },
  { name: "flashcard_owner_subject" },
);

flashcardSchema.index({ userId: 1, subjectId: 1, topicId: 1 }, { name: "flashcard_owner_subject_topic" });
flashcardSchema.index({ userId: 1, subjectId: 1, topicId: 1, importFingerprint: 1 }, {
  unique: true, name: "flashcard_import_identity", partialFilterExpression: { importFingerprint: { $type: "string" } },
});
// An edit or transfer must not leave a stale key or block ordinary library moves.
flashcardSchema.pre("save", function () {
  if (!this.isNew && this.isModified(["question", "answer", "flashcardType", "topicId"])) {
    this.set("importFingerprint", undefined);
    this.markModified("importFingerprint");
  }
});

// Replace stale development schemas without touching stored documents.
if (mongoose.models.Flashcard && (!mongoose.models.Flashcard.schema.path("explanationMode") || !mongoose.models.Flashcard.schema.path("choiceMode") || !mongoose.models.Flashcard.schema.path("explanation") || !mongoose.models.Flashcard.schema.path("importFingerprint"))) mongoose.deleteModel("Flashcard");

export type FlashcardDocument = InferSchemaType<typeof flashcardSchema>;
export const Flashcard: Model<FlashcardDocument> =
  (mongoose.models.Flashcard as Model<FlashcardDocument> | undefined) ??
  mongoose.model<FlashcardDocument>("Flashcard", flashcardSchema);
