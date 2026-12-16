# Abii Import Studio V3

Learners create flashcards manually or use Paste & Import. External tools can use Copy AI Prompt with both strategies and coverage options. Paste supports validation, review, editing, support repair, duplicate checks and explicit saving.

Document extraction and internal generation were retired to reduce operating costs and favor source fidelity and learner control. The owned legacy learner route redirects to Paste & Import. The authorized Admin settings route returns to Settings. The import API rejects generation with 410 and retains bounded, authenticated paste and draft operations.

The existing SmartImport model and collection retain temporary drafts, receipts, identifiers and expiry. Existing flashcards, fingerprints, mastery and review history remain unchanged. Historical Admin settings and audit records are retained.

The extraction worker, provider, generation service, generation quotas and dedicated settings controls were removed. PDF, XML, ZIP and tokenizer direct dependencies were removed.

## Operator cleanup

After deployment, manually remove unused GROQ_API_KEY and SMART_IMPORT_* variables and revoke the retired provider credential. Historical storage can be retained under existing retention policies. No database cleanup is required for paste operation.

## Acceptance

Verify the two creation options, legacy redirects, prompt configurations, paste review, support repair, responsive layout and save retries in a browser before deployment. Browser and database acceptance remain separate from source checks.

## Changed files

- D app/(admin)/admin/settings/smart-import/loading.tsx
- M app/(admin)/admin/settings/smart-import/page.tsx
- D app/(authenticated)/subjects/[subjectId]/topics/[topicId]/import/loading.tsx
- M app/(authenticated)/subjects/[subjectId]/topics/[topicId]/import/page.tsx
- M app/(authenticated)/subjects/[subjectId]/topics/[topicId]/page.tsx
- M app/(authenticated)/subjects/[subjectId]/topics/[topicId]/paste/page.tsx
- M app/api/admin/settings/route.ts
- M app/api/subjects/[subjectId]/topics/[topicId]/import/route.ts
- M components/admin/admin-page-hero.tsx
- M components/admin/admin-settings.tsx
- D components/admin/import-settings-skeleton.tsx
- D components/admin/smart-import-settings.tsx
- M components/subjects/import/client.ts
- M components/subjects/import/edit.tsx
- M components/subjects/import/review.tsx
- M components/subjects/import/skeletons.tsx
- M components/subjects/import/smart-import.tsx
- M components/subjects/import/steps.tsx
- D components/subjects/import/upload.tsx
- M components/subjects/import/workspace-page.tsx
- M components/subjects/topic-detail-client.tsx
- M components/subjects/workspace-skeleton.tsx
- M docs/smart-import-v1-acceptance.md
- M docs/smart-import-v1.md
- M docs/unified-import-v2-implementation.md
- M lib/admin/settings-contract.ts
- M lib/admin/settings.ts
- M lib/auth/redirect.ts
- M lib/smart-import/cards.ts
- D lib/smart-import/config.ts
- D lib/smart-import/extraction/index.ts
- D lib/smart-import/extraction/office.mjs
- D lib/smart-import/extraction/worker.mjs
- D lib/smart-import/generate.ts
- M lib/smart-import/generation-policy.ts
- M lib/smart-import/jobs.ts
- D lib/smart-import/limits.ts
- D lib/smart-import/prepare.ts
- D lib/smart-import/provider.ts
- M lib/smart-import/quota.ts
- D lib/smart-import/settings.ts
- M models/AdminSettings.ts
- M next.config.ts
- M package-lock.json
- M package.json
- M scripts/custom-choices.test.ts
- M scripts/enhanced-flashcards.test.ts
- M scripts/learning-support-v24.test.ts
- M scripts/paste-import.test.ts
- M scripts/reviewer-fidelity.test.ts
- D scripts/smart-import-admin.test.ts
- D scripts/smart-import-extraction.test.ts
- M scripts/smart-import-learner.test.ts
- M scripts/smart-import-storage.test.ts
- D scripts/smart-import.test.ts
- M scripts/unified-import-entry.test.ts
- A docs/import-studio-v3.md
- A scripts/import-studio-v3.test.ts

## Verification

TypeScript passed with `npx tsc --noEmit --incremental false`. Targeted ESLint passed with five unused-import warnings, subsequently removed. Source-only and mocked regression suites passed (46 tests total). `git diff --check` passed. Browser, deployment and live database acceptance remain outstanding.
