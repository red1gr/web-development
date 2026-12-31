#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { contrast } from "../src/tools/color.js";
import { base64Decode, base64Encode, convertTime, formatJson } from "../src/tools/convert.js";
import { scaffold } from "../src/tools/scaffold.js";
import { convertCase, convertColor, inspectUrl } from "../src/tools/inspect.js";
import { convertNumber, escapeHtml, fluidSize, unescapeHtml } from "../src/tools/css.js";
import { convertChmod, convertUnits, countText } from "../src/tools/misc.js";
import { startServer } from "../src/tools/server.js";
import { decodeJwt, hash, secret, slugify, uuid } from "../src/tools/text.js";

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
  hash <text> [algo]         hash text (sha256, sha384, or sha512)
  base64 <encode|decode> <text>
                             convert text to or from Base64
  json <text>                validate and pretty-print JSON
  time [value]               convert a Unix timestamp or ISO date (default: now)
  color <value>              convert a hex or rgb() color to hex, rgb and hsl
  case <words...>            camel, Pascal, snake, kebab and CONSTANT case
  url <url>                  split a URL into its parts
  clamp <min> <max> [narrow] [wide]
                             CSS clamp() for fluid sizes, in px
  escape <text>              escape HTML special characters
  unescape <text>            decode HTML entities
  number <value>             show a number in decimal, hex, octal and binary
  units <length>             convert between px, rem and pt
  count <text>               count characters, words, lines and bytes
  chmod <mode>               convert file permissions, such as 755 or rwxr-xr-x

Options:
  --json                     output structured JSON (where supported)
  --spa                      serve index.html fallback for extensionless routes
  -h, --help                 show this help message
  -v, --version              show version number`;

const rawArgs = process.argv.slice(2);
const flags = new Set(rawArgs.filter((arg) => arg === "--json" || arg === "--spa"));
const [command, ...args] = rawArgs.filter((arg) => arg !== "--json" && arg !== "--spa");
const asJson = flags.has("--json");
const spa = flags.has("--spa");

/** @param {Record<string, string>} result */
function print(result) {
  if (asJson) console.log(JSON.stringify(result));
  else for (const [name, value] of Object.entries(result)) console.log(`${name.padEnd(9)} ${value}`);
}

/**
 * @param {number} count
 */
function need(count) {
  if (args.length < count) throw new Error(`Missing arguments\n\n${HELP}`);
}

/**
 * @param {string} value
 * @param {string} name
 * @param {number} min
 * @param {number} max
 */
function parseInteger(value, name, min, max) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  }
  return num;
}

/**
 * @type {Record<string, () => void | Promise<void>>}
 */
const commands = {
  async new() {
    need(1);
    await scaffold(args[0]);
    console.log(asJson ? JSON.stringify({ created: args[0] }) : `Created ${args[0]}. Run: webkit serve ${args[0]}`);
  },
  async serve() {
    const port = args[1] === undefined ? 3000 : parseInteger(args[1], "Port", 0, 65535);
    const { url } = await startServer(args[0] ?? ".", { port, spa }).catch((error) => {
      if (error.code !== "EADDRINUSE") throw error;
      throw new Error(`Port ${port} is already in use. Try: webkit serve ${args[0] ?? "."} ${port + 1}`);
    });
    console.log(asJson ? JSON.stringify({ url, spa }) : `Serving on ${url}${spa ? " (SPA)" : ""} (Ctrl+C to stop)`);
  },
  contrast() {
    need(2);
    const result = contrast(args[0], args[1]);
    if (asJson) {
      console.log(JSON.stringify({ ...result, ratio: Number(result.ratio.toFixed(2)) }, null, 2));
      return;
    }
    /**
     * @param {boolean} pass
     */
    const status = (pass) => (pass ? "pass" : "fail");
    console.log(`${result.ratio.toFixed(2)}:1`);
    console.log(`  Normal text: AA ${status(result.aa)}  AAA ${status(result.aaa)}`);
    console.log(`  Large text:  AA ${status(result.aaLarge)}  AAA ${status(result.aaaLarge)}`);
  },
  slug() {
    need(1);
    const value = slugify(args.join(" "));
    console.log(asJson ? JSON.stringify({ slug: value }) : value);
  },
  jwt() {
    need(1);
    console.log(JSON.stringify(decodeJwt(args[0]), null, 2));
  },
  secret() {
    const bytes = args[0] === undefined ? 32 : parseInteger(args[0], "Size", 16, 1024);
    const value = secret(bytes);
    console.log(asJson ? JSON.stringify({ secret: value, bytes }) : value);
  },
  uuid() {
    const value = uuid();
    console.log(asJson ? JSON.stringify({ uuid: value }) : value);
  },
  hash() {
    need(1);
    const algorithm = (args[1] ?? "sha256").toLowerCase();
    const digest = hash(args[0], algorithm);
    console.log(asJson ? JSON.stringify({ algorithm, digest }) : digest);
  },
  base64() {
    need(2);
    const [mode, text] = args;
    if (mode !== "encode" && mode !== "decode") throw new Error("Use: webkit base64 <encode|decode> <text>");
    const result = mode === "encode" ? base64Encode(text) : base64Decode(text);
    console.log(asJson ? JSON.stringify({ result }) : result);
  },
  json() {
    need(1);
    console.log(formatJson(args[0]));
  },
  color() {
    need(1);
    print(convertColor(args.join(" ")));
  },
  case() {
    need(1);
    print(convertCase(args.join(" ")));
  },
  clamp() {
    need(2);
    const [min, max, narrow = 320, wide = 1280] = args.map(Number);
    const value = fluidSize(min, max, narrow, wide);
    console.log(asJson ? JSON.stringify({ clamp: value }) : value);
  },
  escape() {
    need(1);
    const result = escapeHtml(args.join(" "));
    console.log(asJson ? JSON.stringify({ result }) : result);
  },
  unescape() {
    need(1);
    const result = unescapeHtml(args.join(" "));
    console.log(asJson ? JSON.stringify({ result }) : result);
  },
  number() {
    need(1);
    print(convertNumber(args[0]));
  },
  units() {
    need(1);
    print(convertUnits(args.join(" ")));
  },
  count() {
    need(1);
    print(countText(args.join(" ")));
  },
  chmod() {
    need(1);
    print(convertChmod(args[0]));
  },
  url() {
    need(1);
    console.log(JSON.stringify(inspectUrl(args[0]), null, 2));
  },
  time() {
    const result = convertTime(args[0] ?? String(Date.now()));
    if (asJson) console.log(JSON.stringify(result));
    else console.log(`${result.iso}\nseconds:      ${result.seconds}\nmilliseconds: ${result.milliseconds}`);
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
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
