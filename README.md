# Aklan DEDP SIP Builder

An offline-first, school-level planning workspace for the Department of Education (DepEd) Division of Aklan. This is a separate implementation; it does not modify the original `aklandedp` application.

## Project principles

- Preserve the original DEDP/SIP indicator catalog and school-directory provenance when migrated.
- Do not fabricate school statistics, baselines, achievements, or funding.
- Distinguish verified, unverified, estimated, and missing values.
- Work offline first; cloud sync is an optional later capability.
- Keep a traceable audit history for important changes.
- Preserve the legacy SIP, Financial Plan, AIP, PPA Directory, and Book 3 export concepts.
- Never merge or deploy without an explicit review/approval.

## Status

The repository has been initialized with the application foundation and implementation plan. Catalog migration, document generation, and export regression tests are staged as follow-on work; exports must not be described as production-ready until they are built and tested.

## Development

```bash
npm install
npm run dev
npm run typecheck
npm test
npm run build
```

## Data integrity

A numeric zero is a valid value and is not equivalent to missing data. Unknown amounts or targets remain null. Any estimated or unverified values must be clearly labelled in the interface and inside generated files.

## Architecture

- React + TypeScript + Vite
- Dexie / IndexedDB for local-first persistence
- Zod for validation
- `docx` and ExcelJS for document/workbook generation

See [IMPLEMENTATION.md](./IMPLEMENTATION.md) for the phased delivery plan and acceptance criteria.
