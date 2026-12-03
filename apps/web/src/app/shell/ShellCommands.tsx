import { Search } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { CommandPalette } from './CommandPalette';
import { GO_SHORTCUTS, HelpSheet, Tour } from './HelpAndTour';
import { ShellActionsProvider, useShellActions, useSingleKeyShortcuts } from './shell-actions';

/** How long `g` waits for the second key of a "go to" shortcut. */
const SEQUENCE_MS = 1500;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  Boolean(target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]'));

/**
 * The command palette, help and the tour, with their keyboard shortcuts: Ctrl+K (or Cmd+K)
 * everywhere; `/`, `?` and `g` then a letter when single-key shortcuts are on and nobody is typing.
 */
export function ShellCommands({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [tour, setTour] = useState(false);
  const [singleKeys] = useSingleKeyShortcuts();
  const waitingForGo = useRef(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPalette((open) => !open);
        return;
      }
      if (!singleKeys || event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) {
        return;
      }
      if (Date.now() < waitingForGo.current) {
        waitingForGo.current = 0;
        const shortcut = GO_SHORTCUTS.find((item) => item.key === event.key.toLowerCase());
        if (shortcut) {
          event.preventDefault();
          void navigate(shortcut.path);
        }
        return;
      }
      if (event.key === '/') {
        event.preventDefault();
        setPalette(true);
      } else if (event.key === '?') {
        event.preventDefault();
        setHelp(true);
      } else if (event.key.toLowerCase() === 'g') {
        waitingForGo.current = Date.now() + SEQUENCE_MS;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, singleKeys]);

  const actions = useMemo(
    () => ({
      openPalette: () => setPalette(true),
      openHelp: () => setHelp(true),
      startTour: () => setTour(true),
    }),
    [],
  );

  return (
    <ShellActionsProvider value={actions}>
      {children}
      <CommandPalette open={palette} onOpenChange={setPalette} />
      <HelpSheet open={help} onOpenChange={setHelp} onTour={() => setTour(true)} />
      <Tour open={tour} onOpenChange={setTour} />
    </ShellActionsProvider>
  );
}

/** The way into the command palette for pointer and touch users, showing its shortcut. */
export function PaletteButton() {
  const { t } = useTranslation();
  const { openPalette } = useShellActions();
  return (
    <button
      type="button"
      data-tour="palette"
      onClick={openPalette}
      className="inline-flex min-h-control items-center gap-2 rounded-full px-3 text-muted hover:bg-surface-sunken hover:text-text sm:border-default sm:border-border"
    >
      <Search aria-hidden="true" className="size-5" />
      <span className="sr-only sm:not-sr-only sm:text-sm">{t('palette.open')}</span>
      <kbd
        aria-hidden="true"
        className="hidden rounded-sm border border-border px-1.5 text-xs md:inline"
        dir="ltr"
      >
        {t('palette.shortcut')}
      </kbd>
    </button>
  );
}
