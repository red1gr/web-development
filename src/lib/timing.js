export const sleep = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Run `fn` once calls have stopped for `wait` ms.
 * @param {(...args: any[]) => unknown} fn
 * @param {number} wait
 */
export function debounce(fn, wait) {
  /** @type {ReturnType<typeof setTimeout>} */
  let timer;
  const debounced = (/** @type {any[]} */ ...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

/**
 * Run `fn` at most once every `wait` ms, on the leading edge.
 * @param {(...args: any[]) => unknown} fn
 * @param {number} wait
 */
export function throttle(fn, wait) {
  let last = -Infinity;
  return (/** @type {any[]} */ ...args) => {
    const now = Date.now();
    if (now - last < wait) return;
    last = now;
    fn(...args);
  };
}

/**
 * Retry an async function with exponential backoff. Honors `signal` to cancel pending retries immediately.
 * @template T
 * @param {(attempt: number) => Promise<T>} fn
 * @param {import("./index.js").RetryOptions} [options]
 */
export async function retry(fn, options = {}) {
  const { retries = 2, backoff = 200, shouldRetry = () => true, signal } = options;
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted();
    try {
      return await fn(attempt);
    } catch (error) {
      if (attempt >= retries || signal?.aborted || !shouldRetry(error, attempt)) throw error;
      await sleep(backoff * 2 ** attempt);
    }
  }
}
