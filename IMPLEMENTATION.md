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

## Template alignment and remaining production work

The user-provided `DEDP-SIP-FINAL TEMPLATE.xlsx` has 13 worksheets: instructions, Dashboard, six Stock Taking worksheets (Outcomes 1–5 and Strategic Levers), SWOT Analysis, SWOT MATRIX, Identification of Challenge, Strategic Intervention, and Financial Plan. The current source catalog contains 71 indicator records transcribed from the six Stock Taking worksheets. The full workbook has now been located and inspected; row-by-row text and layout validation remains in progress.

The uploaded Oquendo ES sample package contains a school-specific 2026–2028 workbook and a Word SIP organized into Parts I–VIII: School Profile, REDP Midterm Review / School Dashboard, Stock Taking, SWOT Analysis, Key and Immediate Challenges, Strategic Directions and Interventions, Financial Plan, AIP, and PPA Directory. The app has corresponding editing workspaces, but the current Excel export is a normalized data workbook rather than a page-for-page reproduction of the source workbook.

The planning horizon and annual funding cycle are separate:
- SIP horizon: CY 2026–2035.
- Basecamp 1 / initial annual Financial Plan and AIP: 2026–2028.
- Basecamp 2: 2029–2031.
- Basecamp 3: 2032–2035.

New school records default to a 2026–2035 SIP horizon and a 2026–2028 Financial Plan/AIP cycle. Changing the SIP horizon resizes annual target fields but does not silently expand the financial cycle.

### Remaining work before production

1. Complete row-by-row validation of the 71 stock-taking indicator records, including nested subject/grade components, source worksheet names, and row provenance.
2. Reproduce the source Dashboard structure, including 2025 baseline, 2026–2028 original/revised targets and reasons, and Basecamp 2/3 target blocks.
3. Align Word and Excel exports with the uploaded Oquendo sample and the 13-sheet source workbook, preserving the Part I–VIII sequence, workbook section names, multi-year target structure, and approval fields.
4. Add the Division of Aklan 25-item SIP appraisal/validation checklist and a readiness report using the official 2/1/0 scoring guide.
5. Add export tests for exact worksheet names/columns, multi-year targets, empty/missing values, formulas, page layout, and legacy migration.
6. Complete offline/PWA and sync conflict handling; cloud authentication and row-level security remain separate security work.
7. Resolve the remaining ExcelJS dependency advisories through a deliberate library decision. Do not force major upgrades or label the branch production-ready until CI and export validation pass.

No merge to `main` and no deployment without explicit approval.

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
