# Agent & Contributor Technical Guidelines

This document defines the architectural invariants, coordinate conventions, and verification rules for making changes to **RemitMerge Studio**.

## Architecture & Invariants

1. **Privacy & Local-Only Data**:
   - All CSV batches, cheque numbers, account details, and archive records remain strictly client-side in `localStorage`.
   - Never send user financial/remittance records to third-party endpoints.
2. **Coordinate System Consistency (HTML Preview vs. `pdf-lib` Export)**:
   - All form field positions (`FieldPlacement`) use physical A4 millimeters (`210mm × 297mm`), where `yMm` is the **text baseline** measured from the top edge of the page.
   - In `MergedFormSheet.tsx`, text overlays anchor baseline via `transform: translateY(-82%)`.
   - In `pdfExporter.ts`, `yPt = pageHeight - (yMm / 297) * pageHeight`. Keep both renderers synchronized whenever modifying field rendering.
3. **PDF Font & Vector Checkmark Rules**:
   - `pdf-lib` StandardFonts (`Helvetica`, `HelveticaBold`, `CourierBold`) use WinAnsi encoding and throw on non-WinAnsi Unicode glyphs (such as `✓`).
   - Always sanitize text with `sanitizeWinAnsi()` before `drawText`, and always draw checkmarks with `drawVectorCheckmark()` (`page.drawLine`).
4. **Duplicate CSV Header Preservation**:
   - Remittance CSV inputs commonly contain multiple columns named `DATE` (e.g., Col 1 = Form Date, Col 5 = Cheque Dated).
   - Never convert CSV rows into plain header-keyed maps before column mapping; always preserve columns by numeric index via `parseRawCsv` in `src/utils/csvParser.ts`.
5. **Backward-Compatible `localStorage` Migrations**:
   - Whenever adding new fields to `DEFAULT_FIELD_PLACEMENTS`, `DEFAULT_BATCH_DEFAULTS`, or `DEFAULT_PRINT_OPTIONS` in `src/data/defaultData.ts`, update the initialization merge logic in `src/App.tsx` so existing users receive new fields without losing saved coordinates or batches.
6. **Changelog & Memory Discipline**:
   - Record every user-facing feature, fix, or schema change in `CHANGELOG.md` and update `package.json` version accordingly.
   - Update `MEMORY.md` whenever domain defaults, form measurements, or persistent workflow constraints change.

## Verification Checklist

Before finalizing any code change:
1. Run `npm run lint` (`tsc --noEmit`) and confirm zero errors.
2. Run `npm run build` (`vite build`) and confirm clean bundle output.
3. Verify both `MergedFormSheet` (screen/print) and `exportMergedFormsPdf` (PDF export) reflect any new fields or formatting options.
