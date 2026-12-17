# Contributing to RemitMerge Studio

Thank you for contributing to RemitMerge Studio! Following these guidelines helps keep the codebase reliable, private, and maintainable.

## Development Workflow

1. Fork or branch from `main` using descriptive branch names (e.g., `feat/ntn-field`, `fix/csv-date-mapping`).
2. Install dependencies with `npm install`.
3. Run the local dev server with `npm run dev`.
4. Read `AGENTS.md` and `MEMORY.md` before modifying form coordinates, PDF export logic, or CSV parsing.

## Commit & Changelog Conventions

- Write clear, imperative commit messages (e.g., `feat: add beneficiary NTN field placement`).
- Update `CHANGELOG.md` under an `[Unreleased]` or versioned heading for any user-visible change.
- Update `package.json` version according to [Semantic Versioning](https://semver.org/).

## Pull Request Checklist

- [ ] `npm run lint` passes with zero TypeScript errors.
- [ ] `npm run build` succeeds cleanly.
- [ ] Changes preserve private client-side storage (`localStorage`) with backward-compatible migrations.
- [ ] Both on-screen preview (`MergedFormSheet`) and exported PDFs (`pdfExporter.ts`) remain aligned in millimeters.
- [ ] `CHANGELOG.md` and `MEMORY.md` are updated where applicable.
