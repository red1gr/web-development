import { sleep } from "./timing.js";

export class HttpError extends Error {
  /**
   * @param {Response} response
   */
  constructor(response) {
    super(`HTTP ${response.status} for ${response.url}`);
    this.name = "HttpError";
    this.status = response.status;
  }
}

/**
 * @param {unknown} error
 */
const isTransient = (error) =>
  !(error instanceof HttpError) || error.status === 429 || error.status >= 500;

/**
 * Fetch JSON with a timeout. Network errors, 429 and 5xx responses are retried with exponential backoff, for GET and HEAD requests only.
 * @param {string | URL | Request} url
 * @param {import("./index.js").FetchJsonOptions} [options]
 */
export async function fetchJson(url, options = {}) {
  const { retries = 2, timeout = 8000, backoff = 300, signal, ...init } = options;
  const request = url instanceof Request ? url : null;
  const method = (init.method ?? request?.method ?? "GET").toUpperCase();
  const callerSignal = signal ?? request?.signal;
  const attempts = method === "GET" || method === "HEAD" ? retries + 1 : 1;

  for (let attempt = 1; ; attempt++) {
    const timeoutSignal = AbortSignal.timeout(timeout);
    const requestSignal = callerSignal
      ? AbortSignal.any([callerSignal, timeoutSignal])
      : timeoutSignal;
    try {
      const response = await fetch(url, { ...init, signal: requestSignal });
      if (!response.ok) throw new HttpError(response);
      return response.status === 204 || method === "HEAD" ? null : await response.json();
    } catch (error) {
      if (
        attempt >= attempts ||
        callerSignal?.aborted ||
        error instanceof SyntaxError ||
        !isTransient(error)
      ) {
        throw error;
      }
      await sleep(backoff * 2 ** (attempt - 1));
    }
  }
}
