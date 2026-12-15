import "server-only";
import { SmartImport, type JobKey } from "@/models/SmartImport";
import { defaultSupport, type GenerationPreferences } from "./generation-policy";
import { candidates, checkDuplicates } from "./cards";
import { generationLimits, providerLimits } from "./config";
import type { DraftCard, Review, Stage } from "./contract";
import { ImportError } from "./errors";
import { extractDocument } from "./extraction/index";
import { active, interrupted, requireDestination } from "./jobs";
import type { Limits } from "./limits";
import { omitted, prepare, type Passage } from "./prepare";
import { groq, invalidResponse, RESERVATION, Throttled, type Provider } from "./provider";
import { learnerKey, pauseProvider, release, reserveCall } from "./quota";

async function generateChunk(provider: Provider, passages: Passage[], remaining: number, signal: AbortSignal,
  limits: Limits, learner: string | null, preferences: GenerationPreferences) {
  const settle = await reserveCall(limits, RESERVATION, learner);
  let usage: number | null = null;
  try {
    const response = await provider.generate(passages, remaining, signal, preferences);
    usage = response.tokens;
    return candidates(response.content, passages, remaining, preferences);
  } catch (error) {
    if (error instanceof Throttled) await pauseProvider(error.seconds);
    throw error;
  } finally {
    await settle(usage);
  }
}

export async function generate(key: JobKey, bytes: Buffer, filename: string, mime: string, limits: Limits,
  timezone: string | undefined, signal: AbortSignal, announce: (stage: Stage) => void, provider = groq(), preferences: GenerationPreferences = defaultSupport) {
  async function stage(state: Stage) {
    if (signal.aborted) throw interrupted();
    const updated = await SmartImport.updateOne({ ...key, state: { $in: active }, deadline: { $gt: new Date() } }, { $set: { state } });
    if (!updated.matchedCount) throw interrupted();
    announce(state);
  }
  await stage("extracting");
  const { segments, warnings } = await extractDocument(bytes, filename, mime, limits, signal);
  bytes.fill(0);
  const chunks = prepare(segments);
  const maxChunks = providerLimits().chunks;
  const drafts: DraftCard[] = [];
  let generated = 0;
  for (let i = 0; i < chunks.length; i++) {
    const remaining = limits.cards - drafts.length;
    if (i >= maxChunks || !remaining || signal.aborted) {
      warnings.push(omitted(chunks.slice(i)));
      break;
    }
    await requireDestination(key);
    await stage("generating");
    try {
      const current = await generationLimits();
      const batch = await generateChunk(provider, chunks[i], remaining, signal, current,
        i === 0 ? learnerKey(key.userId, new Date(), timezone) : null, preferences);
      if ((preferences.hints || preferences.explanations) && remaining > 10 && batch.count >= 10) {
        warnings.push("Check coverage against the source. Learning support limits this batch to ten cards for " + chunks[i][0].source + ".");
      }
      if (batch.invalidChoices) warnings.push(batch.invalidChoices + " generated cards had invalid choices or review formats in " + chunks[i][0].source + ".");
      generated += batch.count;
      drafts.push(...batch.cards);
      if (batch.count > remaining) warnings.push("The card limit was reached within " + chunks[i][0].source + ".");
    } catch (error) {
      if (!drafts.length || !(error instanceof ImportError)) throw error;
      warnings.push(error.message, omitted(chunks.slice(i)));
      break;
    }
  }
  await stage("validating");
  if (generated && !drafts.length) throw invalidResponse();
  await requireDestination(key);
  const checked = await checkDuplicates(key, drafts);
  const cards = checked.filter(card => card.duplicate !== "exact");
  const review: Review = {
    filename, cards, generated, duplicates: drafts.length - cards.length, skipped: generated - drafts.length,
    warnings, expiresAt: "",
  };
  const job = await SmartImport.findOne(key).select("expiresAt").lean();
  if (!job || signal.aborted) throw interrupted();
  review.expiresAt = job.expiresAt.toISOString();
  const ready = await SmartImport.updateOne({ ...key, state: "validating", deadline: { $gt: new Date() } },
    { $set: { state: "review", review, generated: drafts.length } });
  if (!ready.matchedCount) throw interrupted();
  // A failed unlock expires automatically. Never turn a durable review into a false failure.
  await release(key).catch(() => undefined);
  return review;
}
