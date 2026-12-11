# Implementation Plan and Acceptance Criteria

## Delivered in foundation branch

- React + TypeScript + Vite project setup.
- Consistent school SIP model covering school profile, indicator targets, challenges, planning PPAs, Financial Plan, AIP, and migration payload.
- Dexie local database with transactional school/index persistence and audit records.
- Data-quality validation distinguishing missing, unverified, estimated, and verified values.
- Financial amounts stored as integer centavos; null remains unknown and zero remains a valid amount.
- Word SIP export and Excel workbook export scaffolding.
- Document Studio UI with visible data-quality notes.
- Unit tests for financial null/zero handling and data-value validation.

## Next required work before production

1. Import the original `indicators.js`, `schools.js`, and `starter.js` data from the original repository using a reviewed migration script. Preserve per-school-level catalog differences and source-year metadata.
2. Build complete KPI, baseline/target, SWOT, challenge/intervention, PPA, Finance and AIP editing modules.
3. Map the legacy export fields exactly, including original multi-year columns and Book 3 sections, then compare output against approved reference files.
4. Add tests for Word and Excel export contents, table formulas, empty/missing amounts, per-year aggregation, and legacy migration.
5. Add import/export backup JSON, migration versioning, duplicate detection, and audit history UI.
6. Complete offline/PWA and sync conflict handling; cloud auth and row-level security are separate security work.
7. Run dependency installation, typecheck, full tests, and production build in a real Node environment. Do not label this branch production-ready until all pass.

## Data integrity rules

- Never synthesize school enrolment, staffing, reading, nutrition, risk, or achievement data.
- A zero value is different from a blank or null value.
- Estimated and unverified values must carry visible labels into exports.
- Unknown funding values remain null; the export must not imply that an unknown budget is zero.
- Only planning-approved PPA records should be considered ready for implementation funding.
- Source school-directory year and verification state must remain explicit.
- No write to the original repository. No merge to `main` and no deployment without approval.
