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
