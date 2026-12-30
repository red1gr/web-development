#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { contrast } from "../src/tools/color.js";
import { scaffold } from "../src/tools/scaffold.js";
import { startServer } from "../src/tools/server.js";
import { decodeJwt, secret, slugify, uuid } from "../src/tools/text.js";

const { version } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

const HELP = `webkit v${version} — A zero-dependency toolkit for web development

Usage: webkit <command> [options]

Commands:
  new <folder>               create a starter site
  serve [folder] [port]      dev server with live reload (default port: 3000)
  contrast <text> <bg>       WCAG 2.x contrast ratio of two hex colors
  slug <words...>            make a URL-safe slug
  jwt <token>                decode a JWT (no signature verification)
  secret [bytes]             generate a random secret (default: 32 bytes)
  uuid                       generate a random UUID v4

Options:
  -h, --help                 show this help message
  -v, --version              show version number`;

const [command, ...args] = process.argv.slice(2);

function need(count) {
  if (args.length < count) throw new Error(`Missing arguments\n\n${HELP}`);
}

function parseInteger(value, name, min, max) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  }
  return num;
}

const commands = {
  async new() {
    need(1);
    await scaffold(args[0]);
    console.log(`Created ${args[0]}. Run: webkit serve ${args[0]}`);
  },
  async serve() {
    const port = args[1] === undefined ? 3000 : parseInteger(args[1], "Port", 0, 65535);
    const { url } = await startServer(args[0] ?? ".", { port });
    console.log(`Serving on ${url} (Ctrl+C to stop)`);
  },
  contrast() {
    need(2);
    const { ratio, aa, aaa, aaLarge, aaaLarge } = contrast(args[0], args[1]);
    const status = (pass) => (pass ? "pass" : "fail");
    console.log(`${ratio.toFixed(2)}:1`);
    console.log(`  Normal text: AA ${status(aa)}  AAA ${status(aaa)}`);
    console.log(`  Large text:  AA ${status(aaLarge)}  AAA ${status(aaaLarge)}`);
  },
  slug() {
    need(1);
    console.log(slugify(args.join(" ")));
  },
  jwt() {
    need(1);
    console.log(JSON.stringify(decodeJwt(args[0]), null, 2));
  },
  secret() {
    const bytes = args[0] === undefined ? 32 : parseInteger(args[0], "Size", 16, 1024);
    console.log(secret(bytes));
  },
  uuid() {
    console.log(uuid());
  },
};

try {
  if (!command || command === "help" || command === "-h" || command === "--help") {
    console.log(HELP);
  } else if (command === "-v" || command === "--version") {
    console.log(version);
  } else if (Object.hasOwn(commands, command)) {
    await commands[command]();
  } else {
    throw new Error(`Unknown command: ${command}\n\n${HELP}`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
