import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

const dashboardPkg = JSON.parse(
  readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'package.json'), 'utf8'),
) as { version: string };

Object.defineProperty(globalThis, '__APP_VERSION__', {
  configurable: true,
  writable: true,
  value: dashboardPkg.version,
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store.clear();
    },
    getItem(key: string): string | null {
      return store.has(key) ? (store.get(key) as string) : null;
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string): void {
      store.delete(key);
    },
    setItem(key: string, value: string): void {
      store.set(key, String(value));
    },
  };
}

function ensureStorage(
  target: Window & typeof globalThis,
  name: 'localStorage' | 'sessionStorage',
): void {
  let usable: boolean;
  try {
    const candidate = (target as unknown as Record<string, unknown>)[name];
    usable =
      typeof candidate === 'object' &&
      candidate !== null &&
      typeof (candidate as Storage).getItem === 'function' &&
      typeof (candidate as Storage).setItem === 'function' &&
      typeof (candidate as Storage).clear === 'function';
  } catch {
    usable = false;
  }
  if (usable) return;
  Object.defineProperty(target, name, {
    configurable: true,
    enumerable: true,
    writable: true,
    value: createMemoryStorage(),
  });
}

ensureStorage(window as Window & typeof globalThis, 'localStorage');
ensureStorage(window as Window & typeof globalThis, 'sessionStorage');

if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverShim {
    observe(): void {
      /* noop */
    }
    unobserve(): void {
      /* noop */
    }
    disconnect(): void {
      /* noop */
    }
  }
  Object.defineProperty(globalThis, 'ResizeObserver', {
    configurable: true,
    writable: true,
    value: ResizeObserverShim,
  });
}

if (typeof window.matchMedia === 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (query: string): MediaQueryList =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {
          /* noop */
        },
        removeListener: () => {
          /* noop */
        },
        addEventListener: () => {
          /* noop */
        },
        removeEventListener: () => {
          /* noop */
        },
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
  });
}

if (typeof Element !== 'undefined' && typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = function scrollIntoViewShim(): void {
    /* noop */
  };
}

if (typeof HTMLElement !== 'undefined') {
  if (typeof HTMLElement.prototype.hasPointerCapture !== 'function') {
    HTMLElement.prototype.hasPointerCapture = function hasPointerCaptureShim(): boolean {
      return false;
    };
  }
  if (typeof HTMLElement.prototype.releasePointerCapture !== 'function') {
    HTMLElement.prototype.releasePointerCapture = function releasePointerCaptureShim(): void {
      /* noop */
    };
  }
}
