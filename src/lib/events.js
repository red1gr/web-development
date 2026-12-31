/** Minimal pub/sub event bus returning unsubscribe functions. */
export function createEventBus() {
  /** @typedef {(payload?: any) => void} Handler */
  /** @type {Map<string, Set<Handler>>} */
  const listeners = new Map();

  /**
   * @param {string} event
   * @param {Handler} handler
   */
  const off = (event, handler) => {
    const set = listeners.get(event);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) listeners.delete(event);
  };

  /**
   * @param {string} event
   * @param {Handler} handler
   */
  const on = (event, handler) => {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event)?.add(handler);
    return () => off(event, handler);
  };

  /**
   * @param {string} event
   * @param {Handler} handler
   */
  const once = (event, handler) => {
    /**
     * @param {unknown} [payload]
     */
    const wrapped = (payload) => {
      off(event, wrapped);
      handler(payload);
    };
    return on(event, wrapped);
  };

  /**
   * @param {string} event
   * @param {unknown} [payload]
   */
  const emit = (event, payload) => {
    const set = listeners.get(event);
    if (!set) return;
    for (const handler of [...set]) handler(payload);
  };

  /**
   * @param {string} [event]
   */
  const clear = (event) => {
    if (event === undefined) listeners.clear();
    else listeners.delete(event);
  };

  return { on, once, off, emit, clear };
}
