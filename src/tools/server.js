import { watch } from "node:fs";
import { readFile, realpath, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, sep } from "node:path";

const TYPES = {
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

const RELOAD = `<script>new EventSource("/__reload").onmessage = () => location.reload();</script>`;

function injectReload(html) {
  return /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${RELOAD}</body>`) : html + RELOAD;
}

async function resolveFile(root, url) {
  const { pathname, search } = new URL(url, "http://localhost");
  const path = decodeURIComponent(pathname);
  if (path.split(/[/\\]/).some((part) => part.startsWith("."))) return null;
  let file = await realpath(join(root, path));
  if ((await stat(file)).isDirectory()) {
    file = await realpath(join(file, "index.html"));
    // Without the trailing slash, relative asset URLs would resolve one level up.
    if (file.startsWith(root + sep) && !pathname.endsWith("/")) {
      // Collapse leading slashes so the Location can never point to another host.
      return { redirect: `${pathname.replace(/^\/+/, "/")}/${search}` };
    }
  }
  return file.startsWith(root + sep) ? { file } : null;
}

/** Serve `directory` on localhost and reload open pages when a file changes. */
export async function startServer(directory, { port = 3000, spa = false } = {}) {
  const root = await realpath(directory);
  const clients = new Set();

  const server = createServer(async (request, response) => {
    const { port: bound } = server.address();
    // Rejecting other Host values blocks DNS rebinding from web pages.
    if (![`localhost:${bound}`, `127.0.0.1:${bound}`].includes(request.headers.host)) {
      return response.writeHead(403).end("Forbidden");
    }
    if (request.url === "/__reload") {
      response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
      response.write("\n");
      clients.add(response);
      return request.on("close", () => clients.delete(response));
    }
    try {
      const resolved = await resolveFile(root, request.url);
      if (!resolved) throw new Error("outside root");
      const { file, redirect } = resolved;
      if (redirect) return response.writeHead(301, { location: redirect }).end();
      let body = await readFile(file);
      if (extname(file) === ".html") body = injectReload(body.toString());
      response.writeHead(200, {
        "content-type": TYPES[extname(file)] ?? "application/octet-stream",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : body);
    } catch {
      const pathname = (() => {
        try {
          return new URL(request.url, "http://localhost").pathname;
        } catch {
          return "";
        }
      })();
      if (spa && pathname && !extname(pathname) && !pathname.split("/").some((p) => p.startsWith("."))) {
        try {
          const fallback = await realpath(join(root, "index.html"));
          if (fallback.startsWith(root + sep)) {
            const body = injectReload((await readFile(fallback)).toString());
            response.writeHead(200, {
              "content-type": "text/html; charset=utf-8",
              "cache-control": "no-store",
              "x-content-type-options": "nosniff",
            });
            return response.end(request.method === "HEAD" ? undefined : body);
          }
        } catch {
          // Fall through to 404 when no root index.html exists.
        }
      }
      response.writeHead(404).end("Not found");
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });

  let timer;
  const watcher = watch(root, { recursive: true }, (_event, filename) => {
    // Dotfiles and dependencies (.git, node_modules) should not trigger reloads.
    const parts = filename?.split(/[/\\]/) ?? [];
    if (parts.some((part) => part.startsWith(".") || part === "node_modules")) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      clients.forEach((client) => {
        if (!client.writableEnded) client.write("data: reload\n\n");
      });
    }, 80);
  });
  watcher.on("error", (error) => console.error(`Live reload stopped: ${error.message}`));

  return {
    url: `http://localhost:${server.address().port}`,
    close() {
      clearTimeout(timer);
      watcher.close();
      clients.forEach((client) => client.end());
      server.closeAllConnections();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}
