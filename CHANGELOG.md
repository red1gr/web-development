# Changelog

All notable changes to this project will be documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.5.0] - 2026-12-31

### Added

- Base64, JSON formatter and timestamp converter, as `webkit base64`, `webkit json`, `webkit time` and in the playground.
- Color converter, naming-case converter and URL inspector, as `webkit color`, `webkit case`, `webkit url` and in the playground.
- Fluid type generator, HTML entity converter and number base converter, as `webkit clamp`, `webkit escape`, `webkit unescape`, `webkit number` and in the playground.
- CSS unit converter, text counter and file permission calculator, as `webkit units`, `webkit count`, `webkit chmod` and in the playground.

### Changed

- The playground sidebar groups tools into Design, Text, Data and Security.

## [0.4.0] - 2026-12-30

### Changed

- Redesigned the playground: one tool at a time with linkable URLs, a large contrast preview, and a color swap button.

### Added

- JWT issued, valid-from and expiry times in the playground.
- Tests that keep the playground logic in step with the CLI.
- Browser tests, linting and type checking in CI.
- A workflow that publishes a GitHub release from a version tag.
- Favicon, social meta tags and security headers for the playground.
- Node.js 24 in the CI matrix.

### Fixed

- `fetchJson()` no longer retries a POST passed as a `Request`, and honors the `Request`'s abort signal.
- `slugify()` keeps combining marks in non-Latin scripts.
- Dev server redirects directory URLs to a trailing slash, ignores dotfile and `node_modules` changes, and reports watcher errors.
- `webkit serve` explains a busy port.
- Playground copy buttons report clipboard failures.

## [0.3.0] - 2026-12-30

### Added

- Interactive zero-dependency browser playground in `site/` (WCAG contrast, slug, SHA hash, secret, UUID, and JWT inspector) deployed to Vercel.
- `createEventBus()` pub/sub helper in `src/lib/events.js` with TypeScript declarations.
- `retry()` async exponential backoff helper with `shouldRetry` and `AbortSignal` support.
- `hash()` utility and `webkit hash <text> [algo]` command (`sha256`, `sha384`, `sha512`).
- `--json` structured output flag and `--spa` fallback routing flag in CLI and dev server.
- Expanded test coverage (`12/12` passing, `97.71%` line coverage).

## [0.2.0] - 2026-12-30

### Added

- `webkit uuid` command and `uuid()` helper using `node:crypto`.
- Caller `AbortSignal` composition in `fetchJson()` via `AbortSignal.any()`.
- `X-Content-Type-Options: nosniff` header and closed-client guard in the dev server.
- Recursive cross-platform syntax checker (`scripts/check.js`), `jsconfig.json`, and `.gitattributes`.
- TypeScript declarations for browser utilities in `src/lib/index.d.ts` and `types` export entry.
- `-h` / `--help` and `-v` / `--version` CLI flags.
- `aaLarge` and `aaaLarge` WCAG contrast results for large text.
- `HEAD` request support, expanded MIME types, and `</body>`-aware reload script injection in the dev server.
- `npm run check`, `npm run test:coverage`, and `npm start` scripts.
- CLI test suite and expanded edge-case tests across `lib`, `server`, `tools`, and `CLI`.
- `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, issue templates, and PR template.

### Changed

- Stricter validation for `webkit serve` port, `webkit secret` byte length, JWT segment decoding, and `scaffold()` target path.
- Upgraded `README.md` with badges, project layout, examples, and security notes.
- Updated CI workflow with concurrency cancellation and Ubuntu + Windows matrix on Node 20 and 22.

## [0.1.0] - 2026-12-30

### Added

- Starter template with semantic HTML, light/dark CSS base, and ES module script.
- Live-reload dev server and project scaffolder.
- CLI utilities for contrast checking, slug generation, JWT decoding, and secret generation.
- Browser utilities (`fetchJson`, `HttpError`, `createStore`, `debounce`, `throttle`, `sleep`).
- Initial `node:test` suite and GitHub Actions CI workflow.
