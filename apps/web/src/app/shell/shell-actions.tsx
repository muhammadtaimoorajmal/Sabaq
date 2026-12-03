import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

/** Opening the command palette, help and the tour from anywhere in the app. */
interface ShellActions {
  openPalette: () => void;
  openHelp: () => void;
  startTour: () => void;
}

const ShellActionsContext = createContext<ShellActions>({
  openPalette: () => undefined,
  openHelp: () => undefined,
  startTour: () => undefined,
});

export const ShellActionsProvider = ({
  value,
  children,
}: {
  value: ShellActions;
  children: ReactNode;
}) => <ShellActionsContext.Provider value={value}>{children}</ShellActionsContext.Provider>;

export const useShellActions = () => useContext(ShellActionsContext);

const SINGLE_KEYS = 'sabaq.singleKeyShortcuts';
const CHANGED = 'sabaq:shortcuts-changed';

/**
 * Whether single-key shortcuts (such as `g` then `t`) are on, on this device. They can be
 * turned off, as WCAG 2.1.4 requires, for people using speech input or who press keys by
 * accident. Shortcuts with Ctrl always work.
 */
export function useSingleKeyShortcuts(): [boolean, (on: boolean) => void] {
  const read = () => {
    try {
      return window.localStorage.getItem(SINGLE_KEYS) !== 'off';
    } catch {
      return true;
    }
  };
  const [on, setOn] = useState(read);
  useEffect(() => {
    const sync = () => setOn(read());
    window.addEventListener(CHANGED, sync);
    return () => window.removeEventListener(CHANGED, sync);
  }, []);
  const set = (next: boolean) => {
    try {
      window.localStorage.setItem(SINGLE_KEYS, next ? 'on' : 'off');
    } catch {
      // Without storage the choice lasts until the page is reloaded.
    }
    setOn(next);
    window.dispatchEvent(new Event(CHANGED));
  };
  return [on, set];
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    for (const listener of listeners) listener();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    for (const listener of listeners) listener();
  });
}

/** Offers to install Sabaq as an app, where the browser allows it. */
export function useInstallPrompt() {
  const [available, setAvailable] = useState(deferredPrompt !== null);
  useEffect(() => {
    const update = () => setAvailable(deferredPrompt !== null);
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);
  const install = async () => {
    const event = deferredPrompt;
    if (!event) return false;
    await event.prompt();
    const { outcome } = await event.userChoice;
    deferredPrompt = null;
    setAvailable(false);
    return outcome === 'accepted';
  };
  return { available, install };
}
