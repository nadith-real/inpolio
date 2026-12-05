import type { StorageAdapter } from "./adapter";

type StorageErrorHandler = (error: unknown) => void;

let errorHandler: StorageErrorHandler | null = null;

/** Register a callback invoked when a write fails (e.g. quota exceeded). */
export function setStorageErrorHandler(handler: StorageErrorHandler | null): void {
  errorHandler = handler;
}

export class LocalStorageAdapter implements StorageAdapter {
  getItem(key: string): string | null {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string): void {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch (error) {
      // Quota exceeded / private mode previously failed silently and caused data loss.
      // Surface it so the UI can warn the user instead of pretending the save succeeded.
      errorHandler?.(error);
    }
  }

  removeItem(key: string): void {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      /* ignore */
    }
  }
}

export class MemoryAdapter implements StorageAdapter {
  private store = new Map<string, string>();

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }
}
