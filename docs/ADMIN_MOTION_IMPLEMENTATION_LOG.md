# Admin Motion Refinement Implementation Log

## AMR-01 — Overview, Users, Analytics

### Implementation

- Disabled the route-level opacity entrance only for Overview, Users, and Analytics so its parent opacity no longer masks their viewport-owned child reveals. Other Admin consumers retain their current route entry behavior.
- Reused the shared Learner `ScrollReveal` and `StaggerItem` implementation, including its scroll-root detection, adaptive visibility thresholds, root margin, reveal distances, easing, durations, and observer fallback.
- Added independent reveals to Analytics statistics and Overview activity panels; retained independent chart and Analytics panel reveals; added a reveal to the Users directory card and Admin focus-to-reveal support.
- Kept stagger offsets at 120 ms increments with a 240 ms cap and reset them within each group. Reduced-motion behavior and ECharts setup remain unchanged.
- Removed report identity keys that remounted Overview charts and Analytics report content during period changes. Filter and cursor updates keep the existing Users directory reveal mounted.
- Added focused checks to the existing isolated Admin browser fixture for desktop, tablet, and mobile viewports, below-fold visibility, individual entry, reverse and rapid scroll, stagger timing, keyboard focus, reduced motion, and missing observer fallback.

### Verification record

### Verification results

- `npm run typecheck` — passed.
- Targeted ESLint over the three route files, affected Admin and motion components, and `scripts/admin-ui.browser.mjs` — passed.
- `npm run test:admin-overview` — 2/2 passed. `npm run test:admin-users` — 2/2 passed. `npm run test:admin-analytics` — 2/2 passed. These use isolated MongoMemoryServer fixtures.
- `npm run test:admin-ui` with `ABII_TEST_ADMIN_MOTION_ONLY=1`, `ABII_TEST_ADMIN_TARGETS=overview,users,analytics`, and the isolated Admin fixture — passed (1/1). The live Chromium motion checks used 1440×900, 768×900, and 390×780 viewports.
- Browser checks confirmed that selected route boundaries stay fully opaque; every still-offscreen reveal remains hidden until entry; reveal delays are 0/120/240 ms; rendered starts are sampled about 120 ms apart; and the target's offset and dimensions remain stable through reveal. The suite also checked gradual tablet scrolling, rapid jump and reverse scrolling, preservation after return, focus-to-reveal, reduced motion, missing `IntersectionObserver`, ECharts chart marks, and the Admin workspace scroll root.
- The synthetic fixture server closed its browser, Next process, and in-memory replica set during teardown. No production database or account was used.
- Captures were inspected at desktop, tablet, and mobile sizes, including [Overview desktop](admin-motion/evidence/admin-overview-1440.png), [Overview tablet](admin-motion/evidence/admin-overview-768.png), [Users mobile](admin-motion/evidence/admin-users-390.png), and [Analytics mobile](admin-motion/evidence/admin-analytics-390.png). Full-page captures are also retained for each selected route under `docs/admin-motion/evidence/`.
- `npm run build` was attempted once and stopped with `EPERM` creating `.next/server/app/api/auth` in the workspace. A production build could not be verified in this environment.

### Cleanup and limits

- The test harness's `finally` cleanup closed the isolated browser and server processes and stopped the in-memory Mongo replica set. The ignored `.playwright/fixture.json` contains only synthetic fixture values.
- Screenshot files are settled layout captures from the existing Admin screenshot harness; it disables active animation for those captures. Full-motion timing and entry behavior were verified separately in the live browser, and no animation frame series was retained.
- No AMR-02 work was started. The build limitation above is the only outstanding verification issue.

## AMR-02 — Performance, Security, Announcements

### Implementation

- Disabled report-level route entry opacity only on Performance, Security, and Announcements. Removed report/filter identity keys that remounted the monitored content.
- Reused Learner `ScrollReveal`/`StaggerItem` timing, easing, thresholds, scroll-root detection, reveal distances, fallback, reduced-motion, and one-way reveal behavior. Added independent reveals to Performance KPIs and monitoring panels; Security indicators, live session security, charts, evidence panels, and audit explorer; and announcement totals, directory, and details.
- Enabled keyboard focus reveal on the selected interactive panels/items. Retained logical 120 ms stagger groups capped at 240 ms, data fetching, security feedback, skeletons, ECharts, and announcement editor behavior.

### Verification

- `npm run typecheck` — initial run found the missing `StaggerContainer` import in `admin-security.tsx`; the import was fixed, but no rerun was made, so final typecheck status remains unconfirmed.
- Targeted ESLint over the three route files and affected Admin components — passed.
- `git diff --check` — found one trailing space in announcement totals; fixed. It was not rerun. Git also reported configured LF-to-CRLF conversion warnings.
- Desktop/tablet/mobile full-motion manual browser verification was not run in this implementation pass; user-owned visual acceptance remains pending. Per AMR-02 execution constraints, no Next server, fixtures, browser, screenshots, test harness, benchmark, or build was run.

### Cleanup and limitations

- No generated AMR-02 browser artifacts or background services were created. Visual acceptance of viewport entry, stagger timing, scroll behavior, focus, reduced motion, and layout stability remains outstanding.
