# webkit

[![CI](https://github.com/red1gr/web-development/actions/workflows/ci.yml/badge.svg)](https://github.com/red1gr/web-development/actions/workflows/ci.yml)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-blue)](package.json)
[![License](https://img.shields.io/badge/license-Apache%202.0-lightgrey)](LICENSE)

A zero-dependency toolkit for modern web development. Includes an interactive browser playground, a starter template, a live-reload dev server with SPA fallback, everyday CLI utilities with `--json` output, and lightweight typed browser helpers.

**[Open the live playground](https://web-development-red1gr.vercel.app)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/playground-dark.png">
  <img alt="The webkit playground showing the color contrast checker" src="docs/playground-light.png">
</picture>

## Highlights

- **Zero dependencies** — built exclusively on Node.js built-ins and standard Web APIs.
- **Starter template** — semantic HTML, light/dark CSS using `light-dark()`, and an ES module entry point.
- **Live-reload dev server** — Server-Sent Events reload with dotfile filtering, path traversal protection, and Host header validation.
- **Everyday CLI tools** — WCAG contrast checker, URL slug generator, JWT decoder, secret generator, Base64 converter, JSON formatter, timestamp, color and naming-case converters, a URL inspector, fluid type generator, HTML entity converter, number base and CSS unit converters, text counter, and file permission calculator.
- **Typed browser utilities** — copy-ready ES modules in `src/lib` accompanied by `index.d.ts` declarations.

## Quick Start

Requires **Node.js 20+**.

```bash
git clone https://github.com/red1gr/web-development.git
cd web-development
npm link
```

Create and serve a new project:

```bash
webkit new my-site
webkit serve my-site
```

Open `http://localhost:3000`. Editing and saving files reloads the browser automatically. Pass a custom port if needed:

```bash
webkit serve my-site 8080
```

## CLI Reference

| Command | Description |
| --- | --- |
| `webkit new <folder>` | Create a starter site in a new or empty directory |
| `webkit serve [folder] [port]` | Start the local live-reload dev server (default port `3000`) |
| `webkit contrast <text> <bg>` | Check WCAG 2.x contrast ratio for normal and large text |
| `webkit slug <words...>` | Generate a normalized, URL-safe slug |
| `webkit jwt <token>` | Decode a JWT header and payload (no signature verification) |
| `webkit secret [bytes]` | Generate a base64url random secret (`16`–`1024`, default `32`) |
| `webkit uuid` | Generate a random UUID v4 |
| `webkit hash <text> [algo]` | Hash UTF-8 text (`sha256`, `sha384`, or `sha512`) |
| `webkit base64 <encode\|decode> <text>` | Convert UTF-8 text to or from Base64 |
| `webkit json <text>` | Validate and pretty-print JSON |
| `webkit time [value]` | Convert a Unix timestamp or ISO 8601 date (default: now) |
| `webkit color <value>` | Convert a hex or `rgb()` color to hex, RGB and HSL |
| `webkit case <words...>` | camel, Pascal, snake, kebab and CONSTANT case |
| `webkit url <url>` | Split a URL into its parts |
| `webkit clamp <min> <max> [narrow] [wide]` | CSS `clamp()` for fluid sizes, in px |
| `webkit escape <text>` / `unescape <text>` | Escape or decode HTML entities |
| `webkit number <value>` | Show a number in decimal, hex, octal and binary |
| `webkit units <length>` | Convert between px, rem and pt |
| `webkit count <text>` | Count characters, words, lines and bytes |
| `webkit chmod <mode>` | Convert file permissions, such as `755` or `rwxr-xr-x` |
| `--json` | Emit structured JSON output (where supported) |
| `--spa` | Serve `index.html` fallback for extensionless routes in `serve` |
| `webkit -h, --help` | Show CLI usage and options |
| `webkit -v, --version` | Show current version |

### Examples

```bash
# Check contrast accessibility
webkit contrast "#767676" "#fff"

# Generate a clean slug
webkit slug "Été à Salé: Web & Dev!"
# ete-a-sale-web-dev

# Generate a 32-byte random secret
webkit secret

# Decode a JWT payload for inspection
webkit jwt "<header>.<payload>.<signature>"
```

## Browser Utilities

Plain ES modules located in `src/lib` with TypeScript types in `src/lib/index.d.ts`. Copy the folder into your project or import via package exports:

```js
import { createStore, debounce, fetchJson } from "./lib/index.js";

const store = createStore("my-app");
const users = await fetchJson("/api/users", { retries: 3, timeout: 5000 });
store.set("users", users);

window.addEventListener("resize", debounce(() => console.log(innerWidth), 200));
```

| Function | Description |
| --- | --- |
| `fetchJson(url, options)` | Fetch JSON with timeout, caller `AbortSignal` support, and retries for `GET`/`HEAD` |
| `HttpError` | Error subclass thrown for non-2xx HTTP responses (`error.status`) |
| `createStore(prefix, backend)` | Prefixed JSON wrapper around Web Storage that never throws |
| `createEventBus()` | Minimal pub/sub bus (`on`, `once`, `off`, `emit`, `clear`) |
| `retry(fn, options)` | Async retry with exponential backoff, `shouldRetry`, and `AbortSignal` |
| `debounce(fn, wait)` | Delay execution until calls stop; exposes `.cancel()` |
| `throttle(fn, wait)` | Limit execution to at most once per interval (leading edge) |
| `sleep(ms)` | Promise-based delay helper |

## Starter Template

The `template/` directory provides a minimal baseline:

- `index.html` — semantic HTML5 document
- `styles.css` — lightweight CSS reset, focus styles, reduced-motion guard, and automatic light/dark theming via `light-dark()` (2024+ browsers)
- `main.js` — clean ES module script

## Security Notes

- **Dev server:** intended for local development only. It binds to `127.0.0.1`, validates the `Host` header against DNS rebinding, blocks dotfiles, and resolves symlinks inside the root directory.
- **JWT decoder:** `webkit jwt` only decodes Base64URL JSON for debugging. It does **not** verify signatures—never trust its output for authentication or authorization.

See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## Project Structure

```text
.
├── bin/webkit.js          # CLI entry point
├── scripts/check.js       # Cross-platform recursive syntax checker
├── site/                  # Interactive browser playground (deployed to Vercel)
├── src/
│   ├── lib/               # Browser utilities + TypeScript definitions
│   └── tools/             # Color, text, scaffold, and dev server modules
├── template/              # Starter HTML, CSS, and JS files
└── test/                  # Built-in node:test suites
```

## Development

```bash
npm run check          # Syntax-check CLI and source modules
npm test               # Run test suite with node:test
npm run test:coverage  # Run tests with coverage report

npm ci                 # Install dev tools (needed for the three below)
npm run lint           # ESLint
npm run typecheck      # Type-check the JSDoc annotations
npm run test:e2e       # Browser tests (first run: npx playwright install chromium)
```

Contributions are welcome—please read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for version history.

## License

[Apache 2.0](LICENSE)
