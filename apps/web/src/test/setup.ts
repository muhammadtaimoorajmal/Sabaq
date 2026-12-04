import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { mockApi, resetClient } from './api';

// The whole suite runs in parallel; give screens time to appear on a busy machine.
configure({ asyncUtilTimeout: 3000 });

beforeEach(() => {
  // Every test starts signed out, with a healthy API; tests replace routes as needed.
  mockApi();
  // As on a device that has signed in before, so the app asks the API whether a session is left.
  localStorage.setItem('sabaq.signedIn', '1');
});

afterEach(() => {
  cleanup();
  resetClient();
  systemMedia.clear();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute('style');
  for (const name of ['data-theme', 'data-density', 'data-motion', 'lang', 'dir']) {
    document.documentElement.removeAttribute(name);
  }
});

/** System settings the tests can change; read by the matchMedia stand-in below. */
export const systemMedia = new Map<string, boolean>();

// jsdom has no layout engine, so browser APIs that depend on it are replaced with stand-ins.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: systemMedia.get(query) ?? false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
});

class ResizeObserverStandIn {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
globalThis.ResizeObserver ??= ResizeObserverStandIn as unknown as typeof ResizeObserver;

Element.prototype.scrollIntoView ??= vi.fn();
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= vi.fn();
Element.prototype.setPointerCapture ??= vi.fn();
