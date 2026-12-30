export declare function sleep(ms: number): Promise<void>;

export interface DebouncedFunction<T extends (...args: any[]) => any> {
  (...args: Parameters<T>): void;
  cancel(): void;
}

export declare function debounce<T extends (...args: any[]) => any>(
  fn: T,
  wait: number,
): DebouncedFunction<T>;

export declare function throttle<T extends (...args: any[]) => any>(
  fn: T,
  wait: number,
): (...args: Parameters<T>) => void;

export declare class HttpError extends Error {
  readonly status: number;
  constructor(response: Response);
}

export interface FetchJsonOptions extends RequestInit {
  retries?: number;
  timeout?: number;
  backoff?: number;
}

export declare function fetchJson<T = unknown>(
  url: string | URL | Request,
  options?: FetchJsonOptions,
): Promise<T | null>;

export interface StorageBackend {
  getItem?(key: string): string | null;
  setItem?(key: string, value: string): void;
  removeItem?(key: string): void;
}

export interface Store {
  get<T = unknown>(key: string, fallback?: T): T | null;
  set(key: string, value: unknown): boolean;
  remove(key: string): void;
}

export declare function createStore(prefix: string, backend?: StorageBackend): Store;
