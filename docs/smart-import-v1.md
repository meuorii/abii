> Historical record. Superseded by [Import Studio V3](import-studio-v3.md).

# Abii Smart Import V1

**Delivery state — implemented, disabled by default, awaiting deployment and manual acceptance.** The [approved package](wireframes/learner-v3/smart-import-v1/README.md) remains unchanged. The work uses one four-step workflow. The requested Astra model was unavailable in this session.

## Learner and Admin workflow

1. **Upload.** Topic Detail keeps manual creation primary. Import from File opens the owned topic’s import route with its real ancestry. Browse or drop one PDF, DOCX or PPTX. Replace or remove resets consent. File selection stays local.
2. **Generate.** After permission is acknowledged, Generate sends one raw file to Abii. The client displays the active upload. The response streams extraction, generation and validation states. A stopped connection can check the same job. Cancellation discards the draft and aborts work where possible.
3. **Review.** Read source labels, counts, exclusions and any omitted range. Inspect the original excerpt in Edit. Possible duplicates start unchecked. Select all covers all eligible pages, including possible matches. Ten cards render per page. Edits go through the existing validator and an owner-scoped duplicate check. The global dialog confirms removals and discards.
4. **Save.** Explicit approval sends selected IDs and edits only. Save reports confirmed writes and skips. Uncertain or partial writes keep the selection locked for an identical retry. Back to Topic and Import Another keep the destination. Edits, selection and the active job link are tab-local. Refreshing or leaving loses this UI state.

In **Admin → Settings → Smart Import**, administrators can inspect the server-selected model, change availability, set limits, refresh metrics, discard edits or explicitly save. Disabling requires confirmation. The existing fresh-admin transaction checks the settings revision, validates the patch and records `settings.smartImport` without document or credential data. Availability applies at generation and before each provider dispatch. A completed valid review remains savable during a pause or quota outage. The concurrency maximum is one and the UI marks it fixed.

## Files and routes

| Area | New files |
| --- | --- |
| Learner | `app/(authenticated)/subjects/[subjectId]/topics/[topicId]/import/{page,loading}.tsx`, `components/subjects/import/{smart-import,upload,review,edit,skeletons}.tsx`, `components/subjects/import/{client,layout}.ts` |
| Admin | `app/(admin)/admin/settings/smart-import/{page,loading}.tsx`, `components/admin/{smart-import-settings,import-settings-skeleton}.tsx` |
| Server | `app/api/subjects/[subjectId]/topics/[topicId]/import/route.ts`, `models/SmartImport.ts`, `lib/smart-import/{bytes,cards,config,contract,errors,fingerprint,generate,jobs,limits,prepare,provider,quota,save,settings}.ts`, `lib/smart-import/extraction/{index.ts,worker.mjs,office.mjs}` |
| Verification and operators | `scripts/smart-import.test.ts`, `scripts/smart-import-{admin,learner,extraction,storage}.test.ts`, `.env.smart-import.example`, this record |

| Area | Existing files changed |
| --- | --- |
| Learner | `app/(authenticated)/subjects/[subjectId]/topics/[topicId]/page.tsx`, `components/subjects/{topic-detail-client,workspace-skeleton}.tsx` |
| Library integrity | `models/Flashcard.ts`, `app/api/subjects/[subjectId]/flashcards/route.ts`, `lib/topics/service.ts` |
| Administration | `app/api/admin/settings/route.ts`, `components/admin/{admin-navigation,admin-page-hero,admin-settings}.tsx`, `lib/admin/{security-contract,settings-contract,settings}.ts`, `lib/auth/redirect.ts`, `models/AdminSettings.ts` |
| Configuration | `package.json`, `package-lock.json`, `next.config.ts`, `README.md` |

The learner page is `/subjects/[subjectId]/topics/[topicId]/import`. Its API uses the same path with an `/api` prefix. Every request requires the current verified learner, owned subject and owned topic. Mutations use the existing trusted-origin check. The UUID query parameter `job` is scoped to the learner, subject and topic. Responses are private and non-cacheable.

| Method | Behavior |
| --- | --- |
| POST with `action=generate` | Raw document, MIME, URI-encoded X-File-Name and X-Import-Consent set to yes. Returns newline-delimited JSON while work is active. The stream owns completion and error handling. |
| GET | Reads the stored job stage, review or result. An expired or interrupted job cannot silently restart. |
| POST with `action=check` | Checks the remaining IDs and edited contents. Server-owned evidence and card types stay immutable. |
| POST with `action=save` | Checks explicit selected cards and acquires an exclusive writer. Job ID is the idempotency key. |
| DELETE | Invalidates active work or an unsaved review. A cancellation arriving before the upload creates a short-lived cancellation record. It cannot reverse an approved save. |

The protected `/admin/settings/smart-import` page uses `/api/admin/settings?section=smartImport` and the existing settings POST with `action=settings`, `section=smartImport`, revision and validated values. The provider, key and arbitrary model names are outside the patch contract.

## Operator checklist before activation

- [ ] Use Node 22.13+ or a compatible newer Node runtime, Next 15.5 and Mongoose 8. Install the locked dependencies with platform optional dependencies enabled. Keep the existing authenticated app, `MONGODB_URI`, `AUTH_SECRET`, `AUTH_OTP_SECRET`, canonical HTTPS `APP_BASE_URL`, Admin UI flag and Admin MFA configuration in place. The existing Admin mutation path requires transactions.
- [ ] Verify production tracing includes the worker scripts, PDF.js main and worker modules, native canvas package for the target platform and ZIP/XML dependencies. Check worker threads, optional native modules, cold starts, peak RSS and streaming on the intended host. The Node route declares 120 seconds. Generation has a 100-second deadline, 10 seconds for extraction and 20 seconds per provider call. No post-response task, paid queue or object store is required.
- [ ] Verify ingress and middleware allow 4,000,000 raw bytes. [Vercel function limits](https://vercel.com/docs/functions/limitations) document a default 4.5 MB request envelope. This route avoids multipart and base64 expansion. It checks declared length and actual bytes, and bounds edit/save JSON at 3.8 MB. Verify actual plan duration, response buffering and the full gateway path.
- [ ] Provision or verify indexes below, including TTL, before enabling. Check write concern, transaction support, audit permission and real concurrent behavior in approved staging. No backfill or document migration is required.
- [ ] Review the [Groq Services Agreement](https://console.groq.com/docs/legal/services-agreement), organizational approval for learning materials, data location and [Groq data controls](https://console.groq.com/docs/your-data). Default inference can involve temporary safety/reliability logs for up to 30 days, potentially longer under legal obligations. Groq offers configurable Zero Data Retention. Confirm the actual organization's configuration and required opt-outs. Never infer retention settings from the key or claim zero retention based on app settings.
- [ ] Check access to [GPT-OSS 120B](https://console.groq.com/docs/model/openai/gpt-oss-120b) and [strict JSON Schema](https://console.groq.com/docs/structured-outputs). Published context and output limits are 131,072 and 65,536 tokens. Check the organization's [actual limits](https://console.groq.com/docs/rate-limits), including any separate input/output limits and other clients using the same quota. The published free-plan example at inspection was 30 RPM, 1,000 RPD, 8,000 TPM and 200,000 TPD. Those figures do not verify this account. Use a dedicated free allocation and verify billing controls. The application cannot determine billing tier from an API key.
- [ ] Use the server-only [example](../.env.smart-import.example). Keep approval false until privacy, quota, runtime and cost prerequisites have been verified. Do not put keys in public variables, source control, browser code, Admin Settings, analytics or tracing. Exclude request/response bodies, filename headers and provider authorization from infrastructure logs. The pre-existing Git-ignored local example contains credential-like values and is unsuitable for distribution.
- [ ] After all checks, set `SMART_IMPORT_APPROVED=true`, then enable and save in Admin Settings. Missing configuration, a different model/provider, invalid ceilings or missing settings keep generation off. No other AI endpoint or model is used. Pausing in Admin blocks new generation without removing saved cards.

| Server setting | Initial value and bounds |
| --- | --- |
| `SMART_IMPORT_PROVIDER`, `SMART_IMPORT_MODEL`, `GROQ_API_KEY` | Only `groq` and `openai/gpt-oss-120b` with a nonempty server secret |
| `SMART_IMPORT_RPM`, `SMART_IMPORT_TPM`, `SMART_IMPORT_CHUNKS` | 20 (1–30), 8,000 (8,000–100,000), 4 (1–6). Raise only within verified limits. |
| `SMART_IMPORT_MAX_DAILY`, `SMART_IMPORT_MAX_CONCURRENT`, `SMART_IMPORT_MAX_FILE_MB` | 3, 1 and 4 respectively. One file per import. |
| `SMART_IMPORT_MAX_PAGES`, `SMART_IMPORT_MAX_SLIDES`, `SMART_IMPORT_MAX_CARDS` | 100 each. Lower values override larger saved settings. |
| `SMART_IMPORT_MAX_REQUESTS`, `SMART_IMPORT_MAX_TOKENS` | 500 requests and 150,000 tokens per UTC day. Minimum token budget 8,000. |

## Extraction, evidence and coverage

The server worker has no inherited environment, suppresses library output and receives a byte copy. Worker limits include 128 MiB old heap, 16 MiB young heap, a 4 MiB stack and a watchdog at 256 MiB process RSS growth. The RSS check includes other concurrent work and cannot provide hard native-memory isolation. Worker termination releases parser resources. The upload buffer is cleared after extraction or when streaming ends. Original documents are never written to disk or MongoDB.

- **pdfjs-dist 6.5.438** reads PDF text by physical page with rendering, external fetching and interactive content disabled or refused. Scans, protected files, damaged pages and textless pages are handled separately where detectable. No OCR, handwriting or image interpretation. Complex fonts, drawings and reading order may reduce accuracy.
- **yauzl 3.4.0** reads DOCX and PPTX lazily. The shared reader checks signatures, MIME, extension, local and central metadata, expansion and CRC. Generic binary MIME is permitted for browsers lacking a declaration only with all other checks. Limits are 1,024 entries, 24 MB inflated, 8 MB per entry and 300× expansion. Nested or active payloads, unsafe paths and encrypted entries are refused.
- **saxes 6.0.0** parses Office XML with namespace awareness. The parser rejects DTDs, dangerous relationship types and unsafe link targets. Hyperlinks are never followed. Limits include depth 64, 128 attributes per element, 350,000 elements and attributes combined, 10,000 paragraphs per part, 160,000 extracted characters and 5,000 segments. DOCX preserves heading context, numbered paragraph ranges, list groups and table rows. PPTX follows presentation relationship order. No synthetic Word page numbers. The conservative Office profile may reject unusual but legitimate packages.
- **gpt-tokenizer 4.1.2** estimates the prompt using [GPT-OSS Harmony encoding](https://github.com/openai/gpt-oss/blob/main/gpt_oss/tokenizer.py) with its merge cache disabled. Short repeated PDF page edges are removed. Related source text stays together within bounded passages. A chunk targets up to 4,200 encoded source tokens. The serialized request estimate plus 512 framing allowance and 2,304 completion tokens must fit the 8,000-token hold. Provider usage is authoritative when available.

The provider sees only source text and local numeric references. It gets no tool access, filename, learner identity or destination metadata. The server requires structured output and checks the shape, passage, excerpt, question anchor, exact answer phrases, answer lengths and existing card rules. Enumeration uses newline-separated items. Abii has no separate accepted-variants field. Matching evidence reduces hallucinations but cannot establish truth, completeness or immunity to every embedded instruction. Learners must check questions and answers. False rejections are possible, especially for paraphrases, short terms and non-space-delimited languages.

### Generation alignment V3.1

Smart Import and the Paste & Import clipboard prompt share the generation policy in `lib/smart-import/generation-policy.ts`. Definitions ask learners to recall the term from a self-contained description. Facts and processes use direct questions. The policy asks for concise answers, source terminology, meaningful coverage and avoidance of answer leakage and reversed duplicates.

The file provider keeps its existing JSON contract. A Standard card has one element in `answers`. A meaningful Enumeration asks for the exact answer count and has a separate element per item. The same passage must support the complete list. A definition-to-term excerpt quotes both the description and the term so the existing question anchor and verbatim answer checks still apply. Paste retains its tab-delimited format and explicit marker. Question quality, coverage and whether the wording states the right count are prompt requirements and still need learner review. Token budgets and partial-coverage warnings continue to apply.

At 8,000 TPM a second full reservation usually cannot fit in the same minute. Large documents can yield only the first chunk. The review explicitly names omitted ranges and distinguishes skipped candidates and exact matches. Page and slide ceilings are safety ceilings, never coverage guarantees.

## Quotas, records and recovery

- Existing persistent rate limiting counts up to eight generation attempts and 90 other draft requests per learner per minute. Invalid uploads do not consume an import allowance. A learner-wide conditional lease excludes simultaneous generation across topics and tabs. It expires after 100 seconds if a process stops.
- Each dispatch conditionally increments a shared minute bucket and UTC-day bucket. Only the first dispatch reserves a learner allowance, using the existing account study-day key and UTC fallback. Failed pre-dispatch reservations unwind earlier holds. A dispatched attempt counts even on failure or cancellation. Actual reported tokens replace the reservation once. If usage is unknown the reservation stays charged. A Groq 429 creates shared backoff using Retry-After. There is no automatic provider retry. Local UTC windows do not predict every rolling vendor window.
- Admin usage counts jobs started today UTC, including genuine cancellations but excluding cancellation-only records. Completed means final save acknowledgement. Failed includes failed or timed-out generation and unresolved partial results. Generated counts validated candidates before exact exclusions. Reported provider tokens, outstanding holds and local remaining budgets are separate. A five-minute-old or previous-day snapshot is stale. Metrics errors show unavailable. Missing quota accounting blocks generation.
- `SmartImport` has unique learner-prefixed job IDs, indexes on user/topic/state and creation time/state, and an absolute TTL index on expiresAt. Job reads and writes enforce 24-hour expiration independent of asynchronous TTL cleanup. A review retains the filename, cards, excerpts and source labels. Cancellation or confirmed save removes the review. A compact approval digest and outcome support retry until expiry.
- `ImportCounter` uses unique bucket IDs and an absolute TTL. Minute records expire after three minutes, UTC-day records after two days, learner-day records after three days and cooldown records at reset. The active lease is explicitly released or expires logically before TTL cleanup.
- Exact comparisons normalize case, Unicode and whitespace, preserving punctuation. Enumeration identity ignores item order. Same normalized question with a different answer is a possible duplicate. The topic cursor projects only comparison fields. A partial unique index on `Flashcard` covers user, subject, topic and importFingerprint for imported rows. No source text, filename or provider data is added to permanent cards beyond the approved study content. Ordinary edits and transfers clear stale keys. Manual creation checks an imported match under the existing subject revision lock.
- The primary save transaction serializes with library mutations, rechecks ownership and duplicates, inserts real Flashcards and flashcard-created achievement events and finalizes the job. Standalone transaction errors 20/303 use an exclusive writer and stable server-issued ObjectIds. Unordered inserts are re-read, events are upserted with their existing unique keys and only unresolved IDs are retried. Standalone operation cannot provide the same multi-collection isolation as a replica set. If storage is unavailable even for reconciliation the UI reports uncertainty until retry. Keep the tab open. No simulated quiz sessions, review records, streaks or completed requirements are created.
- Confirmed writes invoke badge evaluation and revalidate the subject, topic, dashboard, review, progress and badges paths. The client also refreshes the router and shared activity signals. Existing mastery and scheduling code computes eligibility from cards and review history.

## Verification and manual acceptance

The [acceptance record](smart-import-v1-acceptance.md) includes the test commands, contrast audit, five-width manual checklist, remaining launch gates and individual status for all 64 requirements.
