# Security Policy

## Privacy & Data Handling Architecture

RemitMerge Studio is designed for private office document preparation:
- All CSV imports, cheque/account numbers, beneficiary details, and saved archive logs are processed strictly in the user's browser and persisted locally via `localStorage`.
- Exported PDFs are generated client-side using `pdf-lib` with zero server-side storage or external transmission of financial records.

## Supported Versions

| Version | Supported |
| ------- | --------- |
| 1.1.x   | Yes       |
| 1.0.x   | Security fixes backported as needed |

## Reporting a Vulnerability

If you discover a security or privacy issue (such as unintended data leakage, XSS, or CSV injection vulnerabilities):
1. **Do not** open a public issue containing sensitive banking data, account numbers, or reproduction payloads.
2. Report the issue privately to the repository maintainers with steps to reproduce and impact details.
3. Maintainers will acknowledge receipt, investigate, and issue a patched release documented in `CHANGELOG.md`.
