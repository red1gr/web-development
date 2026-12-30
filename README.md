# webkit

A web development kit with no dependencies: a starter template, a live-reload server, everyday command-line tools and small browser utilities.

## Setup

Needs Node.js 20 or newer.

```bash
git clone https://github.com/red1gr/web-development.git
cd web-development
npm link
```

`npm link` makes the `webkit` command available everywhere.

## Start a site

```bash
webkit new my-site
webkit serve my-site
```

Open http://localhost:3000. Saving a file reloads the page. To use another port: `webkit serve my-site 8080`.

## Commands

| Command                      | What it does                     |
| ---------------------------- | -------------------------------- |
| `webkit new <folder>`        | Create a starter site            |
| `webkit serve [folder] [port]` | Dev server with live reload    |
| `webkit contrast "#767676" "#fff"` | Check WCAG text contrast   |
| `webkit slug Hello World`    | Make a URL slug                  |
| `webkit jwt <token>`         | Decode a JWT without verifying it |
| `webkit secret [bytes]`      | Generate a random secret         |

## Browser utilities

Plain ES modules in `src/lib`. Copy the folder into your project and import what you need:

```js
import { createStore, debounce, fetchJson } from "./lib/index.js";

const store = createStore("my-app");
const users = await fetchJson("/api/users", { retries: 3, timeout: 5000 });
store.set("users", users);

window.addEventListener("resize", debounce(() => console.log(innerWidth), 200));
```

| Function                  | What it does                                        |
| ------------------------- | --------------------------------------------------- |
| `fetchJson(url, options)` | JSON requests with timeout and retries for GET/HEAD |
| `createStore(prefix)`     | `localStorage` that does not throw                  |
| `debounce(fn, ms)`        | Run after calls stop                                |
| `throttle(fn, ms)`        | Run at most once per interval                       |
| `sleep(ms)`               | Promise-based delay                                 |

## Starter template

`template/` holds semantic HTML, a small CSS base with light and dark themes, and a module script. The CSS uses `light-dark()`, so it needs a browser from 2024 or later.

## Development

```bash
npm test
```

The dev server is for local use only. It listens on `127.0.0.1` and does not serve dotfiles.

## License

[Apache 2.0](LICENSE)
