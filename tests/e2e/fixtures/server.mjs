import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import net from "node:net";
import { dirname, resolve } from "node:path";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { SignJWT } from "jose";
import { SESSION_AUDIENCE, SESSION_ISSUER } from "../../../lib/auth/constants.ts";
import { User } from "../../../models/User.ts";
import { Subject } from "../../../models/Subject.ts";
import { SubjectFolder } from "../../../models/SubjectFolder.ts";
import { Folder } from "../../../models/Folder.ts";
import { Topic } from "../../../models/Topic.ts";
import { Flashcard } from "../../../models/Flashcard.ts";
import { ReviewRecord } from "../../../models/ReviewRecord.ts";
import { Notification } from "../../../models/Notification.ts";
import { AchievementEvent } from "../../../models/AchievementEvent.ts";
import { QuizSession } from "../../../models/QuizSession.ts";

const port = Number(process.env.ABII_PLAYWRIGHT_PORT ?? 4174);
const baseURL = "http://127.0.0.1:" + port;
const secret = "playwright-isolated-test-secret-not-for-production-7f91";
const fixturePath = resolve(".playwright/fixture.json");
let mongo;
let next;
let stopping = false;

async function assertPortAvailable() {
  const probe = net.createServer();
  try {
    probe.listen(port, "127.0.0.1");
    await once(probe, "listening");
  } finally {
    await new Promise((resolveClose) => probe.close(() => resolveClose()));
  }
}

async function stop() {
  if (stopping) return;
  stopping = true;
  if (next && next.exitCode === null) {
    next.kill();
    await Promise.race([once(next, "exit"), new Promise((resolveWait) => setTimeout(resolveWait, 5_000))]);
  }
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (mongo) await mongo.stop();
}

try {
  await assertPortAvailable();
  mongo = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1" } });
  const mongoUri = mongo.getUri("abii_phase1_playwright_isolated");
  const parsedMongoUri = new URL(mongoUri);
  assert.equal(parsedMongoUri.hostname, "127.0.0.1", "test database must bind only to loopback");
  assert.match(parsedMongoUri.pathname, /abii_phase1_playwright_isolated/, "test database must use its dedicated synthetic database name");
  assert.ok(secret.length >= 32 && secret.includes("isolated"), "test authentication secret must be isolated and sufficiently long");

  process.env.MONGODB_URI = mongoUri;
  await mongoose.connect(mongoUri);
  const user = await User.create({ name: "Phase One Learner", email: "phase1-learner@example.invalid", passwordHash: "fixture-only", emailVerifiedAt: new Date() });
  const emptyUser = await User.create({ name: "New Phase Two Learner", email: "phase2-empty@example.invalid", passwordHash: "fixture-only", emailVerifiedAt: new Date() });
  const profileUser = await User.create({ name: "Synthetic Profile Learner", email: "phase6-profile@example.invalid", passwordHash: "fixture-only", emailVerifiedAt: new Date(), profileImage: "https://images.example.invalid/phase06-synthetic-avatar.png" });
  const notificationUser = await User.create({ name: "Synthetic Notification Learner", email: "phase7-notifications@example.invalid", passwordHash: "fixture-only", emailVerifiedAt: new Date(), settings: { studyTimezone: "Asia/Manila" } });
  const subjectFolder = await SubjectFolder.create({ userId: user._id, name: "Biology", normalizedName: "biology", position: 0 });
  const subject = await Subject.create({ userId: user._id, subjectFolderId: subjectFolder._id, name: "Long Synthetic Biology Subject Name for Responsive Testing" });
  const subjectFolderTwo = await SubjectFolder.create({ userId: user._id, name: "Earth Studies", normalizedName: "earth studies", position: 1 });
  const unfiledSubject = await Subject.create({ userId: user._id, name: "Unfiled Chemistry" });
  const secondSubject = await Subject.create({ userId: user._id, subjectFolderId: subjectFolderTwo._id, name: "Earth Science" });
  const emptyNoTopicSubject = await Subject.create({ userId: user._id, name: "Empty Practice Subject" });
  const emptyWithTopicSubject = await Subject.create({ userId: user._id, name: "Empty Subject with Topic" });
  const folder = await Folder.create({ userId: user._id, subjectId: subject._id, name: "Cellular Biology" });
  const topic = await Topic.create({ userId: user._id, subjectId: subject._id, folderId: folder._id, name: "Long Synthetic Topic Name for Hero Wrapping Checks" });
  const unfiledTopic = await Topic.create({ userId: user._id, subjectId: subject._id, name: "Unfiled Cell Biology" });
  const unfiledSubjectTopic = await Topic.create({ userId: user._id, subjectId: unfiledSubject._id, name: "Chemical Bonds" });
  const emptyTopic = await Topic.create({ userId: user._id, subjectId: secondSubject._id, name: "Empty Practice Topic" });
  await Topic.create({ userId: user._id, subjectId: emptyWithTopicSubject._id, name: "Ready for Flashcards" });
  const singleQuestionTopic = await Topic.create({ userId: user._id, subjectId: secondSubject._id, name: "Single Question Practice" });
  let editorialSubjectId;
  let editorialTopicId;
  let caughtUpSubjectId;
  let caughtUpCard;
  let singularDueSubjectId;
  let partialMasterySubjectId;
  let partialMasteryCards;
  let completeMasterySubjectId;
  let completeMasteryCards;
  if (process.env.ABII_TEST_PHASE08C2_FIXTURE === "1") {
    const editorialSubject = await Subject.create({ userId: user._id, name: "Phase 08C2 Editorial Library" });
    const editorialTopic = await Topic.create({ userId: user._id, subjectId: editorialSubject._id, name: "A long synthetic Algorithms and Data Structures topic name for wrapping checks" });
    editorialSubjectId = String(editorialSubject._id);
    editorialTopicId = String(editorialTopic._id);
    const caughtUpSubject = await Subject.create({ userId: user._id, name: "Phase 08C3 Caught Up Subject" });
    caughtUpSubjectId = String(caughtUpSubject._id);
    caughtUpCard = await Flashcard.create({ userId: user._id, subjectId: caughtUpSubject._id, question: "Phase 08C3 future review card", answer: "Already scheduled for later." });
    const singularDueSubject = await Subject.create({ userId: user._id, name: "Phase 08C3 Singular Due Subject" });
    singularDueSubjectId = String(singularDueSubject._id);
    await Flashcard.create({ userId: user._id, subjectId: singularDueSubject._id, question: "Phase 08C3 single due card", answer: "Ready for review." });
    const partialMasterySubject = await Subject.create({ userId: user._id, name: "Phase 08C3 Partial Mastery Subject" });
    partialMasterySubjectId = String(partialMasterySubject._id);
    partialMasteryCards = await Flashcard.create([
      { userId: user._id, subjectId: partialMasterySubject._id, question: "Phase 08C3 partial mastery alpha", answer: "Alpha" },
      { userId: user._id, subjectId: partialMasterySubject._id, question: "Phase 08C3 partial mastery beta", answer: "Beta" },
    ]);
    const completeMasterySubject = await Subject.create({ userId: user._id, name: "Phase 08C3 Complete Mastery Subject" });
    completeMasterySubjectId = String(completeMasterySubject._id);
    completeMasteryCards = await Flashcard.create([
      { userId: user._id, subjectId: completeMasterySubject._id, question: "Phase 08C3 complete mastery alpha", answer: "Alpha" },
      { userId: user._id, subjectId: completeMasterySubject._id, question: "Phase 08C3 complete mastery beta", answer: "Beta" },
    ]);
    await Flashcard.create(Array.from({ length: 12 }, (_, index) => ({
      userId: user._id,
      subjectId: editorialSubject._id,
      topicId: editorialTopic._id,
      question: `Phase 08C2 editorial card ${index + 1} ${Array.from({ length: Math.max(0, 10 - index) }, (_, count) => `count-${String(count + index + 1).padStart(2, "0")}`).join(" ")}: explain the algorithm and its behavior as input grows.`,
      answer: index === 0 ? "A long standard answer explains how each operation proceeds, why its invariant holds, and how the cost changes as the input grows while preserving correctness across realistic edge cases." : index === 1 ? "Partition the input around a selected pivot.\nRecursively sort the smaller partitions.\nCombine the ordered ranges while preserving every item.\nVerify the result against the original input." : index === 5 ? "A_VeryLongUnbrokenSyntheticAnswerForCheckingNaturalTextWrappingWithoutHorizontalOverflowOrClippingInTheEditorialCardLayout" : `Phase 08C2 editorial answer ${index + 1}`,
      flashcardType: index === 1 ? "items" : "standard",
    })));
  }
  const standardCard = await Flashcard.create({ userId: user._id, subjectId: subject._id, topicId: topic._id, question: "What is the basic unit of life?", answer: "The cell." });
  const itemsCard = await Flashcard.create({ userId: user._id, subjectId: subject._id, topicId: topic._id, flashcardType: "items", question: "Name two cell structures.", answer: "Nucleus\nMembrane" });
  let phase08eCompletedSessionId;
  if (process.env.ABII_TEST_PHASE08E_FIXTURE === "1") {
    const completed = await QuizSession.create({ userId: user._id, subjectId: subject._id, subjectName: subject.name, type: "random", status: "completed", completedAt: new Date(), expiresAt: new Date(Date.now() + 86400000), questions: [
      { flashcardId: standardCard._id, type: "identification", prompt: standardCard.question, expectedAnswer: standardCard.answer, answered: true, correct: true, userAnswer: standardCard.answer, origin: 0 },
      { flashcardId: itemsCard._id, type: "enumeration-identification", prompt: itemsCard.question, expectedAnswer: itemsCard.answer, answered: true, correct: false, userAnswer: "Nucleus", origin: 1 },
    ] });
    phase08eCompletedSessionId = String(completed._id);
  }
  const unfiledCard = await Flashcard.create({ userId: user._id, subjectId: subject._id, topicId: unfiledTopic._id, question: "What surrounds a cell?", answer: "The cell membrane." });
  const crossSubjectCard = await Flashcard.create({ userId: user._id, subjectId: secondSubject._id, topicId: null, question: "What is a tectonic plate?", answer: "A moving piece of lithosphere." });
  const earthquakeCard = await Flashcard.create({ userId: user._id, subjectId: secondSubject._id, topicId: singleQuestionTopic._id, question: "What travels in an earthquake?", answer: "Seismic waves carry energy through Earth." });
  const futureReviewAt = new Date(Date.now() + 7 * 86_400_000);
  await ReviewRecord.create([crossSubjectCard, earthquakeCard].map((card) => ({ userId: user._id, flashcardId: card._id, result: "correct", questionType: "identification", reviewedAt: new Date(), nextReviewAt: futureReviewAt })));
  if (caughtUpCard) await ReviewRecord.create({ userId: user._id, flashcardId: caughtUpCard._id, result: "correct", questionType: "identification", reviewedAt: new Date(), nextReviewAt: futureReviewAt });
  const masteryRecords = [];
  for (const [subjectCards, cardsToMaster] of [[partialMasteryCards, 1], [completeMasteryCards, 2]]) {
    for (const card of subjectCards.slice(0, cardsToMaster)) {
      for (const [modeIndex, questionType] of ["multiple-choice", "identification", "true-false", "random"].entries()) {
        for (let attempt = 0; attempt < 3; attempt += 1) masteryRecords.push({ userId: user._id, flashcardId: card._id, result: "correct", questionType, reviewedAt: new Date(Date.UTC(2025, 3, modeIndex * 3 + attempt + 1)), nextReviewAt: futureReviewAt });
      }
    }
  }
  if (masteryRecords.length) await ReviewRecord.create(masteryRecords);
  const legacyCard = await Flashcard.create({ userId: user._id, subjectId: unfiledSubject._id, topicId: unfiledSubjectTopic._id, question: "What is an ionic bond?", answer: "An electrostatic attraction." });
  const newCard = await Flashcard.create({ userId: user._id, subjectId: unfiledSubject._id, topicId: unfiledSubjectTopic._id, question: "What is a covalent bond?", answer: "A shared pair of electrons." });
  const practiceCard = await Flashcard.create({ userId: user._id, subjectId: subject._id, topicId: unfiledTopic._id, question: "How are cells grouped?", answer: "Into tissues." });
  if (process.env.ABII_TEST_PHASE08A_FIXTURE === "1") {
    await SubjectFolder.create([
      { userId: user._id, name: "Phase 08A Collection Three", normalizedName: "phase 08a collection three", position: 2 },
      { userId: user._id, name: "Phase 08A Collection Four", normalizedName: "phase 08a collection four", position: 3 },
    ]);
    await Subject.create(Array.from({ length: 12 }, (_, index) => ({ userId: user._id, name: "Phase 08A Unfiled Subject " + (index + 1) })));
    await Subject.create(Array.from({ length: 12 }, (_, index) => ({ userId: user._id, subjectFolderId: subjectFolder._id, name: "Phase 08A Folder Subject " + (index + 1) })));
    await Topic.create(Array.from({ length: 3 }, (_, index) => ({ userId: user._id, subjectId: subject._id, folderId: folder._id, name: "Phase 08A Folder Topic " + (index + 1), description: "Synthetic pagination item", position: index + 1 })));
    await Topic.create(Array.from({ length: 3 }, (_, index) => ({ userId: user._id, subjectId: subject._id, name: "Phase 08A Unfiled Topic " + (index + 1), description: "Synthetic pagination item", position: index + 1 })));
    await Flashcard.create(Array.from({ length: 5 }, (_, index) => ({
      userId: user._id,
      subjectId: subject._id,
      topicId: topic._id,
      question: "Phase 08A synthetic question " + (index + 1) + (index === 0 ? ". Explain how a cell membrane regulates the movement of water, nutrients, and waste while maintaining a stable internal environment." : ""),
      answer: index === 0 ? "The selectively permeable membrane controls what enters and leaves the cell. It allows needed water and nutrients through, removes waste products, and helps keep internal conditions stable as the surrounding environment changes." : "Phase 08A synthetic answer " + (index + 1),
      hint: "Synthetic hint " + (index + 1),
    })));
  }
  const fixtureNow = new Date();
  if (process.env.ABII_TEST_PHASE08B_FIXTURE === "1") {
    await Flashcard.create({ userId: user._id, subjectId: subject._id, topicId: topic._id, flashcardType: "items", question: "Name five cell structures.", answer: "Nucleus\nMembrane\nMitochondrion\nRibosome\nGolgi apparatus" });
    for (const [ageDays, idSuffix] of [[2, "01"], [18, "02"], [45, "03"], [110, "04"]]) {
      const sessionId = new mongoose.Types.ObjectId("0000000000000000000003" + idSuffix);
      const occurredAt = new Date(fixtureNow.getTime() - ageDays * 86_400_000);
      await AchievementEvent.create({
        userId: user._id,
        idempotencyKey: "quiz-completed:" + String(sessionId),
        kind: "quiz-completed",
        sessionId,
        occurredAt,
        subjectId: subject._id,
        subjectName: subject.name,
        quizType: "identification",
        answeredCount: 6,
        correctCount: 4,
        originalQuestionCount: 6,
        firstAttemptCorrectCount: 4,
        scorePercent: 400 / 6,
      });
      if (idSuffix === "01") await AchievementEvent.create({ userId: user._id, idempotencyKey: "resumed-quiz-completed:" + String(sessionId), kind: "resumed-quiz-completed", sessionId, occurredAt, resumed: true });
    }
  }
  for (const card of [standardCard, itemsCard]) {
    for (const ageHours of [73, 49, 25]) {
      const reviewedAt = new Date(fixtureNow.getTime() - ageHours * 60 * 60 * 1000);
      await ReviewRecord.create({ userId: user._id, flashcardId: card._id, result: "correct", questionType: "identification", reviewedAt, nextReviewAt: new Date(reviewedAt.getTime() + 24 * 60 * 60 * 1000) });
    }
  }
  await ReviewRecord.create({ userId: user._id, flashcardId: practiceCard._id, result: "wrong", questionType: "identification", reviewedAt: new Date(fixtureNow.getTime() - 11 * 60 * 1000), nextReviewAt: new Date(fixtureNow.getTime() - 60 * 1000) });
  await ReviewRecord.create({ userId: user._id, flashcardId: crossSubjectCard._id, result: "correct", questionType: "identification", reviewedAt: fixtureNow, nextReviewAt: new Date(fixtureNow.getTime() + 86_400_000) });
  await ReviewRecord.collection.insertOne({ userId: user._id, flashcardId: legacyCard._id, questionType: "identification", reviewedAt: new Date(fixtureNow.getTime() - 30 * 60 * 1000), nextReviewAt: new Date(fixtureNow.getTime() - 10 * 60 * 1000) });
  await ReviewRecord.collection.insertOne({ userId: user._id, flashcardId: unfiledCard._id, result: "wrong", questionType: "identification", reviewedAt: new Date(fixtureNow.getTime() - 2 * 60 * 60 * 1000) });
  const token = await new SignJWT({ sv: user.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user._id))
    .setIssuedAt()
    .setExpirationTime("20m")
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .sign(new TextEncoder().encode(secret));
  const emptyToken = await new SignJWT({ sv: emptyUser.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(emptyUser._id))
    .setIssuedAt()
    .setExpirationTime("20m")
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .sign(new TextEncoder().encode(secret));
  const profileToken = await new SignJWT({ sv: profileUser.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(profileUser._id))
    .setIssuedAt()
    .setExpirationTime("20m")
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .sign(new TextEncoder().encode(secret));
  const notificationToken = await new SignJWT({ sv: notificationUser.sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(notificationUser._id))
    .setIssuedAt()
    .setExpirationTime("20m")
    .setIssuer(SESSION_ISSUER)
    .setAudience(SESSION_AUDIENCE)
    .sign(new TextEncoder().encode(secret));
  const otherNotificationTypes = ["flashcards_due", "study_streak", "unfinished_quiz", "daily_study_reminder", "study_inactivity", "account_security", "whats_new"];
  const notificationNow = new Date();
  await Notification.create(Array.from({ length: 102 }, (_, index) => ({
    userId: notificationUser._id,
    type: index < 3 ? "badge_unlocked" : index < 6 ? "quiz_milestone" : index === 8 ? "whats_new" : index < 17 ? "weekly_progress" : otherNotificationTypes[(index - 17) % otherNotificationTypes.length],
    title: index === 0 ? "Long synthetic notification title for responsive wrapping checks" : `Synthetic update ${index + 1}`,
    message: `Synthetic learning update ${index + 1} with enough supporting copy to check natural wrapping in narrow layouts.`,
    target: index % 10 === 8 ? null : index % 10 === 2 ? "/badges" : "/review",
    dedupeKey: `phase07:${index}`,
    metadata: {},
    readAt: index >= 100 ? new Date(notificationNow.getTime() - 60_000) : null,
    createdAt: new Date(notificationNow.getTime() - index * 60 * 60 * 1000),
    updatedAt: new Date(notificationNow.getTime() - index * 60 * 60 * 1000),
  })));
  await mongoose.disconnect();
  await mkdir(dirname(fixturePath), { recursive: true });
  await writeFile(fixturePath, JSON.stringify({ baseURL, token, emptyToken, profileToken, notificationToken, subjectId: String(subject._id), topicId: String(topic._id), folderId: String(folder._id), subjectFolderId: String(subjectFolder._id), subjectFolderTwoId: String(subjectFolderTwo._id), unfiledSubjectId: String(unfiledSubject._id), secondSubjectId: String(secondSubject._id), emptyNoTopicSubjectId: String(emptyNoTopicSubject._id), emptyWithTopicSubjectId: String(emptyWithTopicSubject._id), unfiledTopicId: String(unfiledTopic._id), emptyTopicId: String(emptyTopic._id), singleQuestionTopicId: String(singleQuestionTopic._id), editorialSubjectId, editorialTopicId, caughtUpSubjectId, singularDueSubjectId, partialMasterySubjectId, completeMasterySubjectId, phase08eCompletedSessionId, standardCardId: String(standardCard._id), itemsCardId: String(itemsCard._id), newCardId: String(newCard._id), standardAnswer: "The cell.", itemsAnswer: ["Nucleus", "Membrane"] }), "utf8");

  const isolatedEnv = {
    ...process.env,
    MONGODB_URI: mongoUri,
    AUTH_SECRET: secret,
    AUTH_OTP_SECRET: "",
    APP_BASE_URL: baseURL,
    NODE_ENV: "development",
    ABII_ADMIN_UI_ENABLED: "false",
    ABII_ANNOUNCEMENTS_DELIVERY_ENABLED: "false",
    ABII_SECURITY_EVENTS_ENABLED: "false",
    ABII_PERF_MONGODB_URI: "",
    ABII_DEMO_PASSWORD: "",
    ADMIN_MFA_KEY_ID: "",
    ADMIN_MFA_KEYS: "",
    BREVO_API_KEY: "",
    BREVO_SENDER_EMAIL: "",
    BREVO_SENDER_NAME: "",
    CLOUDINARY_API_KEY: "",
    CLOUDINARY_API_SECRET: "",
    CLOUDINARY_CLOUD_NAME: "",
    CRON_SECRET: "",
    EMAIL_ASSET_BASE_URL: "",
    SUPPORT_INBOX_EMAIL: "",
    SUPPORT_TICKET_ENCRYPTION_KEY: "",
    SUPPORT_TICKET_ENCRYPTION_KEY_ID: "",
    NEXT_TELEMETRY_DISABLED: "1",
    PORT: String(port),
  };
  for (const name of ["ABII_TEST_ADMIN_LAYOUT_ONLY", "ABII_TEST_ADMIN_TARGETS", "ABII_TEST_ADMIN_VIEWPORTS", "ABII_ADMIN_SCREENSHOTS", "ABII_TEST_PRODUCTION_GATE"]) delete isolatedEnv[name];
  next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: process.cwd(), env: isolatedEnv, stdio: ["ignore", "inherit", "inherit"], windowsHide: true,
  });
  next.once("exit", () => { if (!stopping) void stop(); });
  const shutdown = () => { void stop().finally(() => process.exit(0)); };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
  await new Promise(() => {});
} catch (error) {
  console.error("Phase 01 Playwright isolated fixture server failed:", error);
  await stop();
  process.exitCode = 1;
}
