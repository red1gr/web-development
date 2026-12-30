/** JSON values in Web Storage that never throw when storage is unavailable. */
export function createStore(prefix, backend) {
  const storage = () => backend ?? globalThis.localStorage;
  const full = (key) => `${prefix}:${key}`;

  return {
    get(key, fallback = null) {
      try {
        const raw = storage().getItem(full(key));
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        storage().setItem(full(key), JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    remove(key) {
      try {
        storage().removeItem(full(key));
      } catch {
        return;
      }
    },
  };
}
