# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.1] - 2026-12-16

### Added
- **Vercel Deployment Configuration**: Added `vercel.json` specifying the Vite framework preset, `dist` output directory, SPA rewrite rule preserving `/assets/` and `/favicon.ico`, immutable asset caching, and security headers.
- **Git & Deploy Hygiene**: Added `.vercel` to `.gitignore` and documented zero-env-var Vercel deployment steps in `README.md`.

## [1.1.0] - 2026-12-16

### Added
- **Beneficiary NTN / Registration Number**: Added `companyNtn` field placement (`x: 65.0mm, y: 125.9mm`), shared default input in Form Details, and per-record override column in Data & Import.
- **Authority to Third Party to Collect (Permanent Defaults)**: Added `authorizedPersonName` (`x: 27.5mm, y: 234.0mm`) defaulted to `Muhammad Nadeem` and `authorizedPersonCnic` (`x: 37.5mm, y: 239.7mm`) defaulted to `37402-7362639-`.
- **Top Date DD-MMM-YYYY Formatting**: Added `formatDateDDMMMYYYY` utility and `dateFormatDDMMMYYYY` print option (enabled by default) to normalize dates such as `08-Sep-26` into `08-Sep-2026` (or `08-SEP-2026` when block letters are active).
- **LocalStorage Schema Migration**: Automatically merges newly added field placements, authorized collector defaults, and date formatting options into existing browser-saved sessions.
- **Repository Governance & Docs**: Added `CHANGELOG.md`, `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `LICENSE`, `AGENTS.md`, `MEMORY.md`, and `.github/` templates.

## [1.0.0] - 2026-12-16

### Added
- **Data & CSV Import Workspace**: RFC-4180 CSV parser preserving duplicate column headers by index, interactive column mapping, inline cell editing, cheque group filtering, and CSV export.
- **Form Merge Workspace**: Interactive A4 (`210 × 297 mm`) WYSIWYG overlay editor with drag-to-reposition fields, 14-digit account box pitch calibration, global printer margin offsets, Page 1 / Page 2 preview, and pre-printed paper mode.
- **PDF Archiving & Browser Print**: Multi-page vector-text PDF generation with `pdf-lib` (using `Z-FRONT` / `Z-BACK` templates or custom uploaded backgrounds) and exact `@media print` A4 sheet pagination.
- **Half-A4 Dispatch Labels Workspace**: `210 × 148.5 mm` dispatch slips supporting 2-up A4 sheets (with dashed cut line) and 1-up Half-A4 sheets, plus per-record or grouped-by-cheque modes.
- **Saved Records Ledger**: Local browser archive log tracking batch totals, branch summaries, status (`Prepared`, `Printed`, `Dispatched`), batch reload, and PDF/CSV re-export.
