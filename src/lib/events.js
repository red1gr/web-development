/** Minimal pub/sub event bus returning unsubscribe functions. */
export function createEventBus() {
  const listeners = new Map();

  const off = (event, handler) => {
    const set = listeners.get(event);
    if (!set) return;
    set.delete(handler);
    if (set.size === 0) listeners.delete(event);
  };

  const on = (event, handler) => {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
    return () => off(event, handler);
  };

  const once = (event, handler) => {
    const wrapped = (payload) => {
      off(event, wrapped);
      handler(payload);
    };
    return on(event, wrapped);
  };

  const emit = (event, payload) => {
    const set = listeners.get(event);
    if (!set) return;
    for (const handler of [...set]) handler(payload);
  };

  const clear = (event) => {
    if (event === undefined) listeners.clear();
    else listeners.delete(event);
  };

  return { on, once, off, emit, clear };
}
