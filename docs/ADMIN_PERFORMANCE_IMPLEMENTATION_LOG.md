# ABII Admin Performance Implementation Log (APRO)

## APRO-01 — Diagnosis and baseline

- Diagnosis confirmed that Security summary and explorer paths originally read both source collections separately. The eligible unsearched first page now reuses successful summary scans and merges only the bounded candidates.
- Historical before/after development benchmark artifacts cover all eight routes with 3 fresh-browser-cache and 5 warm-browser samples per route. They used isolated synthetic data, had high run-to-run variation, and the latest after file has one `/admin/performance` timeout among 64 samples. These are not production comparisons and show no consistent speedup. Keep the JSON artifacts; do not repeat the broad benchmark on this machine.
- User-provided development measurements, including the latest follow-up, are in `docs/admin-performance/evidence/apro-baseline.json` and summarized in the roadmap. They are observations, not controlled benchmarks.
- The initial System Performance request was reported at 15,561ms, with subsequent requests at 868ms and 1,063ms. The intermittent initial delay remains unresolved.

## APRO-02 — Security and Performance

- Security query reuse applies only when both summary sources succeeded and there is no exact search or cursor. Exact search, cursor scans, partial-source behavior, coverage, retention, and cursor semantics remain unchanged. Candidate merging is bounded and stable.
- Existing Security integration passed 3/3 after the current report instrumentation and pagination regression addition. This verifies report values, filters, pagination, search, ordering, and partial-source behavior.
- Development-only timings use existing server timing utilities and log operation names and durations, without request values or report contents: authorization; audit/event summary and explorer reads; storage-handle lookup; summary processing; merge/filter; report construction; total report. Mongo acquisition time is included in query timings; the handle lookup is not a readiness probe.
- Security's latest manual report duration was 906.6ms within a 1,340ms page request. The user reports database retrieval dominates calculations; locally collected phase timings are still needed to confirm this split.
- Performance report source remains unchanged: telemetry and reminders are already concurrent and bounded. The existing 7/7 Performance integration pass is reused because `lib/admin/performance.ts` has not changed. The initial 15,561ms outlier is not resolved.
- Settings API source inspection found parallel profile/config reads followed by monitoring report construction through `readPerformance("1h")`. Development timings now separate authorization, profile/config reads, monitoring report, and snapshot. Latest user observations were 360ms page, 375ms API, 98.8ms snapshot, and 36.6ms monitoring report; these remain development-only.

## APRO-03 — Global Admin

- Users and Support retain the report-only Suspense boundaries introduced earlier; full-document navigation remains in place for fresh authorization. Their route-specific tests were not rerun in this final cleanup pass.
- Session snapshot generation now reuses the active account read from full session validation rather than performing a second account query. The existing validation still checks current session version, MFA-derived claims, environment, absolute and inactivity deadlines, audit-storage readiness, and fresh-auth requirements.
- Admin activity handling uses one shell effect and a ref-backed request gate. Link clicks defer activity recording to the destination document. Failed or non-401 responses clear the gate for a later retry. A successful response triggers the session-card refresh only when the server advanced the activity timestamp. Server-side 120-second write throttling and expiry checks are unchanged.
- Initial session and Settings loads are guarded against React Strict Mode effect replay. Settings has a user-visible retry after a failed load; session status retains its Retry action. No persistent authorization cache was introduced.

## APRO-04 — Verification and hardening

- Mongo-backed Users regression passed 2/2, including deterministic directory page boundaries and private learning-data scoping. Mongo-backed Support integration passed 1/1, including atomic creation/rollback and cursor-paginated activity history.
- The user reports current-tree `npx tsc --noEmit` passed; `npm run lint` had zero errors and three established warnings; `npm run build` passed (14.0s compile, 44/44 static pages); and `git diff --check` passed with line-ending warnings. These are user-executed results and were not repeated.
- Earlier focused checks remain applicable: Security 3/3, Admin session 4/4, Settings 4/4, Support unit 3/3, Users validation 1/1, and Performance 7/7 reused because its report implementation is unchanged. Session integration covers MFA, activity throttling/advance, inactivity, revocation, expiry, and fresh-auth safeguards.
- Focused browser verification was deferred: the harness starts Next, Chromium, and a Mongo replica set and still executes broad flows when route-focused. Available memory was about 1.4 GB, with prior OS error 1450 on this machine. Cross-tab behavior, browser request counts/retry, progressive rendering, charts, and Hero geometry remain unverified in this pass. The existing 768px Hero observation is not weakened.
- No new server or browser process was started. Both Mongo-backed tests completed their own cleanup. No process was terminated.

## Cleanup and remaining operator verification

- Removed the temporary benchmark runner and its package script, the benchmark-only large synthetic fixture mode, and a duplicate server stop in `scripts/admin-ui.browser.mjs`. Historical benchmark JSON remains preserved.
- The baseline snapshot was removed after confirming no process command line referenced it, all 1,098 non-build snapshot file paths existed in the live workspace, all 15 APRO-touched tracked files in the snapshot matched Git `HEAD`, and its root screenshots were duplicates. APRO source baseline remains available through Git `HEAD` and historical evidence.
- Moved four synthetic Admin Settings/Support screenshots from `.tmp-admin-grid-stability/` to `docs/admin-performance/evidence/ui-baseline/` with a provenance note. Removed the temporary screenshot directory and the inspected disposable `debug.log`. Added scoped ignore rules for regenerated local snapshot/screenshot directories. No Node, MongoDB, browser, or test process was terminated.
- The benchmark-only fixture generator and package command were removed; no benchmark JSON was deleted. The browser regression harness retains its existing route/security assertions and hero checks.
- No dependency, production database, index, migration, retention policy, or deployment changes were made.

Manual verification must use a local isolated synthetic Admin fixture. In DevTools Network, clear entries and load `/admin/security`; count `/api/admin/session` and `/api/auth/admin-activity`, and record only request status and timing. In the Next.js terminal, record `[perf] admin security authorization`, summary/explorer audit/event queries, summary processing, explorer merge/filter, report construction, and total report. Repeat with exact search/category filters and route navigation. Verify one activity request across a navigation, that a failed request can retry on a later event, no snapshot refresh on `updated:false`, and a session refresh after an actual timestamp update. Also verify report values/coverage, cursor behavior, expiry redirect, revocation, cross-tab refresh, and fresh-auth safeguards. These browser checks remain outstanding.

For Settings, record the API authorization, profile/config reads, monitoring report, and snapshot timings. For all eight routes, check initial loading, content, filters/report periods, chart rendering and resize, search/pagination, empty/error states, hero geometry, animations, and scroll behavior. Keep all timings labeled development-only. Do not collect sensitive identifiers or evidence contents. Production performance and field Core Web Vitals remain unmeasured.
