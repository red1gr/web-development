# Changelog

All notable changes to this project will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.2.0] - 2026-12-30

### Added

- TypeScript declarations for browser utilities in `src/lib/index.d.ts` and `types` export entry.
- `-h` / `--help` and `-v` / `--version` CLI flags.
- `aaLarge` and `aaaLarge` WCAG contrast results for large text.
- `HEAD` request support, expanded MIME types, and `</body>`-aware reload script injection in the dev server.
- `npm run check`, `npm run test:coverage`, and `npm start` scripts.
- CLI test suite and expanded server and tool tests.
- `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, issue templates, and PR template.

### Changed

- Stricter integer validation for `webkit serve` port and `webkit secret` byte length.
- Upgraded `README.md` with badges, project layout, examples, and security notes.
- Updated CI workflow to run syntax checks and test coverage on Node 20 and 22.

## [0.1.0] - 2026-12-30

### Added

- Starter template with semantic HTML, light/dark CSS base, and ES module script.
- Live-reload dev server and project scaffolder.
- CLI utilities for contrast checking, slug generation, JWT decoding, and secret generation.
- Browser utilities (`fetchJson`, `HttpError`, `createStore`, `debounce`, `throttle`, `sleep`).
- Initial `node:test` suite and GitHub Actions CI workflow.
