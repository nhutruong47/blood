import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

/**
 * Node 26 ships a global `localStorage` getter that resolves to `undefined` unless the process was
 * started with `--localstorage-file`. Vitest fills jsdom globals onto globalThis but leaves that
 * existing (non-configurable) property alone, so `window.localStorage` ends up undefined inside the
 * jsdom environment. Install a real in-memory Storage so the auth/API code under test can use it.
 */
class MemoryStorage implements Storage {
  #map = new Map<string, string>();

  get length(): number {
    return this.#map.size;
  }

  clear(): void {
    this.#map.clear();
  }

  getItem(key: string): string | null {
    return this.#map.has(key) ? (this.#map.get(key) as string) : null;
  }

  key(index: number): string | null {
    return [...this.#map.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.#map.delete(key);
  }

  setItem(key: string, value: string): void {
    this.#map.set(key, String(value));
  }
}

for (const target of [globalThis, window]) {
  Object.defineProperty(target, 'localStorage', {
    configurable: true,
    writable: true,
    value: new MemoryStorage(),
  });
}

// globals are off, so testing-library's implicit auto-cleanup does not register itself.
afterEach(() => {
  cleanup();
  localStorage.clear();
});
