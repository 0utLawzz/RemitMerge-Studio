# Project Memory

Persistent domain knowledge, calibrated measurements, and permanent user requirements for **RemitMerge Studio**.

## Domain & Assets

- **Target Form**: Meezan Bank Limited — Remittance Application Form (Effective from Dhu al-Qidah 1444 / June 2023), A4 portrait (`210mm × 297mm`, PDF size `595.4 × 841.8 pt`).
  - Front template PDF: `/public/assets/aistudio/Z-FRONT_dbb67d6a.pdf`
  - Front preview image: `/public/assets/aistudio/Z-FRONT_page-0001_9c1d6f81.jpg` (`1241 × 1754 px`)
  - Back template PDF (Terms & Conditions, Page 2 of 2): `/public/assets/aistudio/Z-BACK_bf918623.pdf`
  - Back preview image: `/public/assets/aistudio/Z-BACK_page-0001_3d942f27.jpg` (`1241 × 1754 px`)
- **Sample CSV Structure** (`/public/assets/aistudio/DATA_e438ab79.csv`):
  - Headers: `DATE,AMOUNT (F),AMOUNT (WORDS),C NO,DATE,BRANCH,S#`
  - Note: Col 1 (`DATE`) maps to top `Form Date`; Col 5 (`DATE`) maps to `Cheque Dated`.

## Calibrated Millimeter Landmarks (A4 Front Page)

- Top `Date:` (`formDate`): `x=14.5mm, y=29.2mm` (formatted as `DD-MMM-YYYY` by default)
- `Branch Name and Code:` (`branch`): `x=102.0mm, y=29.2mm`
- `Amount (in figure):`: `x=36.5mm, y=78.9mm`
- `Amount (in words):`: `x=36.5mm, y=85.1mm`
- `Beneficiary Individual ID / CNIC`: `x=67.5mm, y=120.4mm`
- `Beneficiary Company NTN / Reg`: `x=65.0mm, y=125.9mm`
- `Account Title`: `x=28.0mm, y=185.6mm`
- `Account Number (14 Digits)`: `x=47.6mm, y=192.3mm` (`boxPitch=4.02mm`, `gap=1.75mm` after digit 4)
- `Cheque Number`: `x=132.0mm, y=192.2mm`
- `Cheque Dated`: `x=170.5mm, y=192.2mm`
- `Authority to Third Party — Authorized Person`: `x=27.5mm, y=234.0mm`
- `Authority to Third Party — CNIC`: `x=37.5mm, y=239.7mm`

## Permanent User Preferences & Defaults

- **Permanent Authorized Collector**:
  - Name: `Muhammad Nadeem`
  - CNIC: `37402-7362639-` (editable in Form Details if completed/changed)
- **Date Format**: Top `Date` formatted as `DD-MMM-YYYY` (e.g., `08-Sep-2026` / `08-SEP-2026` in uppercase mode).
- **Dispatch Labels & Postal Print Tags**: Half-A4 size (`210mm × 148.5mm`), supporting 2 labels per A4 page (with dashed center cut line) or 1 label per Half-A4 sheet, and two styles:
  - **Postal Print Tag (`postal-tag`)**: Structured `TO | FROM` dispatch tag with Brandex logo selector (`modern-horizontal`, `column-monogram`, `round-badge`, `ornate-seal`), custom postal recipient list or CSV batch merge, blush address panel, and vector phone cells.
  - **Bank Dispatch Slip (`bank-slip`)**: Instrument/remittance dispatch summary grouped per `S#` or combined by `Cheque No + Branch`.
  - Default `FROM` sender: `ST NO 22, NEAR AL NAFEES HOSPITAL, OPPO THE SPIRIT SCHOOL, FARASH TOWN PHASE II, ISLAMABAD`, Phone `03360015004`.

## Version History Summary

- `v1.0.0`: Initial release (CSV mail merge, A4 form overlay, PDF archive export, Half-A4 dispatch labels, local Saved Records).
- `v1.1.0`: Added Beneficiary NTN field, permanent Third-Party Authority defaults (`Muhammad Nadeem`, `37402-7362639-`), `DD-MMM-YYYY` top date formatting, and governance/memory docs.
- `v1.1.1`: Configured `vercel.json`, `.gitignore` (`.vercel`), and Vercel deployment instructions in `README.md`.
- `v1.2.0`: Adopted Brandex Law Associates crimson & gold styling, added 4 selectable Brandex logos, added Half-A4 Postal Print Tag layout & PDF export, spreadsheet column filters, auto rupee words, and calendar date pickers.
