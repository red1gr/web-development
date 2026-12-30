# Security Policy

## Scope

`webkit` is a local developer toolkit:

- The live-reload server (`webkit serve`) is strictly for local development and is not designed for production hosting.
- `webkit jwt` decodes JWT segments without verifying cryptographic signatures. Do not use it for authentication or authorization decisions.

## Built-in Protections

The local dev server includes:

- Loopback-only binding (`127.0.0.1`)
- `Host` header validation to mitigate DNS rebinding
- Dotfile blocking (e.g. `.env`, `.git`)
- Canonical path checks via `realpath()` to prevent directory traversal

## Reporting a Vulnerability

If you discover a security issue, please avoid opening a public issue. Report it privately through GitHub Security Advisories or contact the repository owner directly with:

1. A short description of the issue and potential impact
2. Steps to reproduce
3. Your Node.js version and operating system
