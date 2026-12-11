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

## Catalog migration now committed

The original source data has been imported from `antoninotolentino2022-boop/aklandedp` and retained as JSON with source blob SHAs:

- QBEDP indicator catalog: K6 92, K10 137, K12 179, SEC 179 records; level-specific descriptions remain distinct.
- Aklan school directory: 380 records across 19 districts. The source identifies SY 2024–2025, so every record is marked `needs-review`.
- Starter narratives: 70 editable templates and 3 aliases. These are examples, not verified school facts.
- A searchable school directory picker is connected to the School Profile screen.
- A QBEDP indicator browser supports search, outcome filtering, selection, and N/A reason entry.
- A baseline and three-year target editor records values with status, source, evidence, and remarks; N/A entries require a justification.
- `scripts/migrate-legacy-catalog.mjs` regenerates the JSON files from the three original source files placed in `legacy-source/` (or a path passed as the first argument).

## Next required work before production

1. Complete KPI and baseline/target editing, including annual planning labels and indicator applicability reasons.
2. Build complete SWOT, challenge/intervention, PPA, Finance and AIP editing modules.
3. Map the legacy export fields exactly, including original multi-year columns and Book 3 sections, then compare output against approved reference files.
4. Add tests for Word and Excel export contents, table formulas, empty/missing amounts, per-year aggregation, and legacy migration.
5. Add import/export backup JSON, migration versioning, duplicate detection, and audit history UI.
6. Complete offline/PWA and sync conflict handling; cloud auth and row-level security are separate security work.
7. Run dependency installation, typecheck, full tests, and production build in a real Node environment. Do not label this branch production-ready until all pass.

## SWOT Studio delivered in foundation branch

- Added an evidence-first SWOT workspace with Strengths, Weaknesses, Opportunities, and Threats.
- Each entry captures a title, description, evidence/source reference, optional QBEDP indicator link, possible root cause, and strategic response.
- Entries remain drafts unless a planning-team member explicitly marks them validated; validation requires a title, description, and evidence reference.
- SWOT records are stored in the school's local SIP record. Older saved records without SWOT data remain compatible.
- No sample narrative or invented school statistic is automatically inserted.

## Improvement Planning delivered in foundation branch

- Added a challenge workspace that can convert validated, evidence-backed SWOT weaknesses into improvement challenges without duplicating existing links.
- Challenge records support a QBEDP indicator link, challenge statement, gap analysis, baseline/target/actual fields, documented root causes with category and evidence, and strategic directions.
- When a weakness is linked to a selected QBEDP target, its baseline and first annual target are copied as starting references; actual remains blank. No numeric gap is calculated or invented.
- Challenges can also be created manually and remain in draft until reviewed.
- A challenge can create a linked draft PPA record. The draft is not treated as approved or funded; its outputs, lead, beneficiaries, dates, and other details still require completion.

## Data integrity rules

- Never synthesize school enrolment, staffing, reading, nutrition, risk, or achievement data.
- A zero value is different from a blank or null value.
- Estimated and unverified values must carry visible labels into exports.
- Unknown funding values remain null; the export must not imply that an unknown budget is zero.
- Only planning-approved PPA records should be considered ready for implementation funding.
- Source school-directory year and verification state must remain explicit.
- No write to the original repository. No merge to `main` and no deployment without approval.
