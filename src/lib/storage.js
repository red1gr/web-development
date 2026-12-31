/**
 * JSON values in Web Storage that never throw when storage is unavailable.
 * @param {string} prefix
 * @param {import("./index.js").StorageBackend} [backend]
 */
export function createStore(prefix, backend) {
  const storage = () => /** @type {Storage} */ (backend ?? globalThis.localStorage);
  /**
   * @param {string} key
   */
  const full = (key) => `${prefix}:${key}`;

  return {
    /**
     * @param {string} key
     * @param {unknown} [fallback]
     */
    get(key, fallback = null) {
      try {
        const raw = storage().getItem(full(key));
        return raw === null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    /**
     * @param {string} key
     * @param {unknown} value
     */
    set(key, value) {
      try {
        storage().setItem(full(key), JSON.stringify(value));
        return true;
      } catch {
        return false;
      }
    },
    /**
     * @param {string} key
     */
    remove(key) {
      try {
        storage().removeItem(full(key));
      } catch {
        return;
      }
    },
  };
}
