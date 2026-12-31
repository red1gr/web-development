# Contributing

Thanks for contributing to `webkit`.

## Core Principles

- **Zero runtime dependencies:** rely on Node.js built-ins and standard Web APIs.
- **Small, readable modules:** keep functions focused and easy to copy or inspect.
- **Cross-platform safe:** use `node:path` and standard file APIs so tools work on Windows, macOS, and Linux.

## Local Setup

Requires Node.js 20 or newer.

```bash
git clone https://github.com/red1gr/web-development.git
cd web-development
npm run check
npm test
```

## Making Changes

1. Create a descriptive branch from `main`.
2. Follow the formatting rules in `.editorconfig` (2-space indentation, LF line endings, final newline).
3. Update or add tests in `test/` for any new behavior or bug fixes.
4. Update `README.md` and `CHANGELOG.md` when changing user-facing features or CLI commands.
5. Run checks before opening a pull request:

```bash
npm ci
npm run lint
npm run typecheck
npm run check
npm run test:coverage
npm run test:e2e
```

## Commit Style

Use concise Conventional Commit prefixes:

- `feat:` — new feature
- `fix:` — bug fix
- `docs:` — documentation changes
- `test:` — adding or updating tests
- `chore:` — maintenance, CI, or tooling updates
