#!/usr/bin/env node
import { contrast } from "../src/tools/color.js";
import { scaffold } from "../src/tools/scaffold.js";
import { startServer } from "../src/tools/server.js";
import { decodeJwt, secret, slugify } from "../src/tools/text.js";

const HELP = `Usage: webkit <command>

  new <folder>               create a starter site
  serve [folder] [port]      dev server with live reload
  contrast <text> <bg>       WCAG contrast of two hex colors
  slug <words...>            make a URL slug
  jwt <token>                decode a JWT (no verification)
  secret [bytes]             generate a random secret`;

const [command, ...args] = process.argv.slice(2);

function need(count) {
  if (args.length < count) throw new Error(`Missing arguments\n\n${HELP}`);
}

const commands = {
  async new() {
    need(1);
    await scaffold(args[0]);
    console.log(`Created ${args[0]}. Run: webkit serve ${args[0]}`);
  },
  async serve() {
    const { url } = await startServer(args[0] ?? ".", { port: Number(args[1] ?? 3000) });
    console.log(`Serving on ${url} (Ctrl+C to stop)`);
  },
  contrast() {
    need(2);
    const { ratio, aa, aaa } = contrast(args[0], args[1]);
    console.log(`${ratio.toFixed(2)}:1  AA ${aa ? "pass" : "fail"}  AAA ${aaa ? "pass" : "fail"}`);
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
    console.log(secret(Number(args[0] ?? 32)));
  },
};

try {
  if (!command || command === "help" || command === "--help") console.log(HELP);
  else if (Object.hasOwn(commands, command)) await commands[command]();
  else throw new Error(`Unknown command: ${command}\n\n${HELP}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
