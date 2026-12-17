# RemitMerge Studio

A private, browser-based mail-merge, A4 PDF archival, and Half-A4 dispatch label printing workspace for Remittance Application Forms.

## Overview

RemitMerge Studio replaces manual MS Word mail-merge workflows with a deterministic, millimeter-accurate web workspace:

- **CSV Import & Inline Editing**: Parses remittance CSV sheets while preserving duplicate column headers by index (e.g., separate top `Form Date` and `Cheque Dated` columns).
- **Form Background Mail Merge**: Overlays merged fields, checkmarks, and 14-digit account box digits directly onto the official Remittance Application Form (`210 × 297 mm` A4), with interactive drag-and-nudge calibration.
- **Pre-Printed Paper Support**: Toggle between full form background printing and data-only overlay printing, with optional Page 2 (Terms & Conditions) inclusion.
- **Multi-Page PDF Archiving**: Generates crisp vector-text multi-page PDFs locally via `pdf-lib` for official record keeping.
- **Half-A4 Dispatch Labels**: Produces `210 × 148.5 mm` dispatch slips in either 2-up A4 sheet mode (with center cut line) or single Half-A4 paper mode, per record or grouped by cheque number.
- **Private Local Persistence**: Records, field coordinates, defaults, and saved batch logs stay strictly inside browser `localStorage` with zero external server uploads.

## Getting Started

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm run lint    # TypeScript type-checking (tsc --noEmit)
npm run build   # Production Vite build
```

## Deploying to Vercel

This project is pre-configured for one-click static deployment on Vercel via `vercel.json`:

- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**: None required (all CSV processing, PDF generation, and record archiving run privately in the browser).

To deploy from the Vercel CLI:

```bash
npx vercel --prod
```

Or import the GitHub repository directly in the Vercel dashboard — `vercel.json` handles SPA routing, `/assets/*` caching, and security headers automatically.

## Project Structure

- `src/types.ts` — Core TypeScript interfaces for records, defaults, field placements, and archive batches
- `src/data/defaultData.ts` — Default form millimeter coordinates, date/amount formatters, and sample dataset
- `src/utils/csvParser.ts` — Duplicate-header-safe RFC-4180 CSV parser and column mapper
- `src/utils/pdfExporter.ts` — `pdf-lib` generator for A4 form archives and Half-A4 dispatch labels
- `src/components/` — Workspace modules (`DataWorkspace`, `FormMergeWorkspace`, `DispatchLabelsWorkspace`, `RecordsArchiveWorkspace`)

## Documentation & Governance

- [Changelog](./CHANGELOG.md)
- [Contributing Guidelines](./CONTRIBUTING.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Security Policy](./SECURITY.md)
- [Agent Guidelines](./AGENTS.md)
- [Project Memory](./MEMORY.md)
