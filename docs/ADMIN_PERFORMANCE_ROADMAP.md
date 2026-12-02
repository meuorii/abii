# ABII Admin Performance Roadmap (APRO)

## Status

APRO-01 has historical synthetic-route measurements and user-collected Next.js development timings; neither is production evidence. APRO-02 preserves Security scan reuse/bounded merging and adds development-only phase timing. APRO-03 preserves Users/Support report-only Suspense boundaries and removes confirmed session/activity request duplication. APRO-04's focused Security/session/Settings, Mongo-backed Users/Support, typecheck, lint, production build, and diff checks are recorded as passed (some user-executed, as marked in the evidence). Focused browser lifecycle verification and manual request-count/progressive-rendering checks remain pending. No production-mode or field performance result is available.

## Findings and decisions

| Route/component | Finding and evidence | Severity | Decision |
|---|---|---:|---|
| `/admin/security` — `lib/admin/security.ts` | Default unsearched first-page report read both source collections for the 12,000-row summary, then repeated both reads for the 600-row explorer page. Existing integration test covers summary, filters, cursor pagination, and partial-source failure. | High | Reuse successful summary scans for first-page explorer rows when there is no exact search or cursor. Keep independent reads for searches, later pages, and partial summary failures. |
| `/admin/performance` — `lib/admin/performance.ts` | Telemetry and reminder reads are already concurrent, bounded, projected to the report pipeline, and use cached index checks; existing isolated integration verifies coverage, metrics, indexes, and read failure. No measured processing hotspot established. | Unconfirmed | No speculative change. |
| Users and Support | Page-level query waits were moved under report-only Suspense boundaries so the hero can render first. Mongo-backed Users directory and Support atomicity/cursor tests pass; these do not verify browser streaming behavior. | Partially verified | Manually verify early hero/independent content and report completion. |
| Security report instrumentation | Existing server timing helpers now report authorization, audit/event query duration for summary/explorer phases, storage-handle lookup, summary processing, merge/filter processing, report construction, and full report time in development logs. Operation labels contain no query values or security evidence. Mongo connection acquisition is included in query duration; the synchronous handle lookup is not a connection-readiness check. | Implemented; unmeasured after change | Compare phase timings in a local isolated development session. |
| Admin session requests | Snapshot generation used `validateAdminSession()` followed by a second `readActiveAdmin()`; it now reuses the account read returned by full session validation. Initial session fetch is guarded against React Strict Mode effect replay. Activity responses request a session snapshot refresh only when the 120-second activity write actually updated the session. | Source-confirmed read/request reduction; runtime count unmeasured | Verify request counts and revocation/inactivity behavior manually and with `admin-session.test.ts`. |
| Admin activity requests | Separate pathname and interaction effects both POSTed on initial visible page load. They now share one listener and ref-backed 120-second request gate; link clicks defer the request to the destination document. Failed/non-401 requests clear the gate so a later event can retry. Server activity write cadence and expiry validation are unchanged. | Source-confirmed duplicate path removed; runtime count unmeasured | Verify one request across navigation and retry after a failed request. |
| Settings API | GET reads profile/settings concurrently, then builds monitoring state from `readPerformance("1h")`; this is a concrete source path matching the reported 2,539ms initial API request. Development timings now separate authorization, profile/settings reads, monitoring report, and snapshot. Client initial load has a Strict Mode replay guard. | Instrumented; no post-change timing | Use local DevTools and `[perf]` timings before considering further optimization. |
| Latest manual dev log observations | Security 14,515ms including 827ms compilation; Performance 2,451ms initial / 496ms subsequent; Overview 1,418ms / 803ms; Users 2,011ms; Analytics 1,427ms; Announcements 2,386ms; Support 1,172ms; Settings 1,024ms and its initial API request 2,539ms. Five session requests on Security, typically two activity requests per navigation, and subsequent Mongo connection acquisitions usually under 10ms were reported. | User-collected; development only | Security is the priority. New phase timings should locate its delay. These observations do not justify pool changes or speculative caching. |
| Latest manual follow-up | Security page 1,340ms; report 906.6ms, with database retrieval dominating calculations. Performance subsequent 868ms and 1,063ms, but one initial request reached 15,561ms; its intermittent initial delay remains unresolved. Users 559ms; Analytics 561ms; Settings page/API 360/375ms, snapshot 98.8ms, monitoring report 36.6ms; Admin session API 287ms. | User-collected; development only | Record as observed only. Do not claim controlled gains; instrumented phases need local recheck. |
| All eight Admin routes | Recovered before/after benchmark artifacts contain 3 fresh-browser-cache samples and 5 same-browser warm samples per route in development mode. The after run has one failed sample and several slower medians; the runs are noisy and are not evidence of an optimization win. | Mixed / inconclusive | Use the recorded values below; do not claim the latency targets achieved. |
| Browser verification | Focused Playwright execution was deferred with about 1.4 GB free because the harness starts Next, Chromium, and an isolated Mongo replica set, and route focusing still executes broad flows. Cross-tab activity/session behavior, retry/request counts, progressive rendering, charts, and the existing 768px Security hero observation have no current browser verification. | Pending | Manual verification on isolated synthetic fixtures; keep the approved tablet Hero minimum and do not weaken the existing assertion. |

### Recovered route timings (milliseconds)

Values are medians from `apro-benchmark-before-repeat.json` and `apro-benchmark-after-final.json`. Cold means a fresh browser cache against an already warmed server; warm means the same browser and server after the first visit. These are development-mode numbers from an isolated synthetic dataset and are not production budgets. The after artifact contains one failed sample across 64 measurements.

| Route | Before cold / warm | After cold / warm | Assessment |
|---|---:|---:|---|
| `/admin/security` | 1,448 / 1,047 | 15,493 / 1,922 | Regressed/noisy; inspect outlier before comparison |
| `/admin/performance` | 1,450 / 1,145 | 2,567 / 2,178 | Regressed |
| `/admin` | 2,753 / 1,581 | 2,281 / 2,217 | Mixed |
| `/admin/analytics` | 1,640 / 1,304 | 2,054 / 2,133 | Regressed |
| `/admin/users` | 1,255 / 1,174 | 2,192 / 1,895 | Regressed |
| `/admin/announcements` | 997 / 852 | 1,780 / 2,044 | Regressed |
| `/admin/support` | 889 / 762 | 1,882 / 2,010 | Regressed |
| `/admin/settings` | 1,283 / 1,143 | 4,302 / 1,974 | Mixed; cold result noisy |

## APRO-04 targets

Historical benchmarks and manually collected development logs do not establish any APRO latency target as achieved. The intermittent 15,561ms initial `/admin/performance` request remains unresolved. Production timings and field INP remain unmeasured; local LCP/CLS observations do not establish field Core Web Vitals. No production database was used or modified.

| Target | Status | Evidence |
|---|---|---|
| Visible navigation feedback ≤100ms; warm shell/content ≤500ms | Unmeasured | No consistent input-feedback or authorized-shell measurement. |
| Warm Security/Performance report ≤1,500ms; 40% reduction where justified | Unmeasured | Development benchmark medians exceed target; noisy and not isolated report latency. Security source read count fell 4→2 on the eligible path. |
| Other affected routes 25% reduction; heavy client work 30% reduction | Unmeasured | Route medians generally regressed; no controlled client-work comparison. |
| LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 | Unmeasured | Local artifact proxies are not field Core Web Vitals. |
| Zero authorization and reporting accuracy regressions | Partially verified | Security (3), session (4), Settings (4), Mongo-backed Users (2), Mongo-backed Support (1), and Support unit (3) passed; prior Performance integration (7) reused because unchanged. User reports current typecheck/lint/build/diff checks passed. Browser lifecycle and manual request-count checks remain pending. |

### Final verification reconciliation

The user ran `npx tsc --noEmit` (pass), `npm run lint` (zero errors, three established warnings), `npm run build` (pass; 14.0s compilation and 44/44 static pages), and `git diff --check` (pass with line-ending warnings) against the current implementation before this documentation-only reconciliation. This agent then ran Mongo-backed Users 2/2 and Support integration 1/1 sequentially. The browser harness was deferred for resource safety, not reported as a pass. See the evidence JSON and implementation log for the split of user-executed and agent-executed checks.

See [implementation log](ADMIN_PERFORMANCE_IMPLEMENTATION_LOG.md) and [machine-readable evidence](admin-performance/evidence/apro-baseline.json).
