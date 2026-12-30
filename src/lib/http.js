import { sleep } from "./timing.js";

export class HttpError extends Error {
  constructor(response) {
    super(`HTTP ${response.status} for ${response.url}`);
    this.name = "HttpError";
    this.status = response.status;
  }
}

const isTransient = (error) =>
  !(error instanceof HttpError) || error.status === 429 || error.status >= 500;

/**
 * Fetch JSON with a timeout. Network errors, 429 and 5xx responses are retried
 * with exponential backoff, for GET and HEAD requests only.
 */
export async function fetchJson(url, options = {}) {
  const { retries = 2, timeout = 8000, backoff = 300, ...init } = options;
  const method = (init.method ?? "GET").toUpperCase();
  const attempts = method === "GET" || method === "HEAD" ? retries + 1 : 1;

  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
      if (!response.ok) throw new HttpError(response);
      return response.status === 204 || method === "HEAD" ? null : await response.json();
    } catch (error) {
      if (attempt >= attempts || error instanceof SyntaxError || !isTransient(error)) throw error;
      await sleep(backoff * 2 ** (attempt - 1));
    }
  }
}
