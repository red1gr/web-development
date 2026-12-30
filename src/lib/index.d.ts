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

export interface RetryOptions {
  retries?: number;
  backoff?: number;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  signal?: AbortSignal;
}

export declare function retry<T>(
  fn: (attempt: number) => Promise<T>,
  options?: RetryOptions,
): Promise<T>;

export interface EventBus<Events extends Record<string, unknown> = Record<string, unknown>> {
  on<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): () => void;
  once<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): () => void;
  off<K extends keyof Events>(event: K, handler: (payload: Events[K]) => void): void;
  emit<K extends keyof Events>(event: K, payload?: Events[K]): void;
  clear<K extends keyof Events>(event?: K): void;
}

export declare function createEventBus<
  Events extends Record<string, unknown> = Record<string, unknown>,
>(): EventBus<Events>;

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
