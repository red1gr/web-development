export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Run `fn` once calls have stopped for `wait` ms. */
export function debounce(fn, wait) {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

/** Run `fn` at most once every `wait` ms, on the leading edge. */
export function throttle(fn, wait) {
  let last = -Infinity;
  return (...args) => {
    const now = Date.now();
    if (now - last < wait) return;
    last = now;
    fn(...args);
  };
}

/**
 * Retry an async function with exponential backoff.
 * Honors `signal` to cancel pending retries immediately.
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
