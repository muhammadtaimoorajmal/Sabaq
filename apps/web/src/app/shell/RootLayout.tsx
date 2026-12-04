import type { ParseKeys } from 'i18next';
import { useQueryClient } from '@tanstack/react-query';
import { WifiOff, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router';
import { useConnection } from '../../api/connection';
import { Button, SkipLink } from '../../components/ui';
import { relativeTime } from '../../lib/dates';

/** Route metadata: each route names its page for the document title. */
export interface RouteHandle {
  title: ParseKeys;
}

/**
 * After each navigation: set the document title and move focus to the new page's heading, so
 * screen-reader and keyboard users know the page changed (single-page apps do not do this by
 * themselves). The first load keeps the browser's default focus.
 */
function RouteEffects() {
  const { t } = useTranslation();
  const matches = useMatches();
  const location = useLocation();
  const firstRender = useRef(true);
  const handle = [...matches]
    .reverse()
    .find((match) => (match.handle as RouteHandle | undefined)?.title)?.handle as
    RouteHandle | undefined;
  const page = handle ? t(handle.title) : t('common.appName');

  useEffect(() => {
    document.title = handle ? t('shell.pageTitle', { page }) : t('common.appName');
  }, [handle, page, t]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const focusHeading = (heading: HTMLElement | null) => {
      if (!heading) return;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    };
    const id = location.hash.slice(1);
    if (!id) {
      focusHeading(document.querySelector<HTMLElement>('main h1'));
      return;
    }
    // A link to part of a page (such as /settings#section-calendar): wait briefly for that part
    // to render, then bring it into view and move focus to its heading.
    let frame = 0;
    const until = Date.now() + 2000;
    const find = () => {
      const target = document.getElementById(decodeURIComponent(id));
      if (target) {
        target.scrollIntoView({ block: 'start' });
        focusHeading(target.querySelector<HTMLElement>('h2, h3') ?? target);
      } else if (Date.now() < until) {
        frame = requestAnimationFrame(find);
      } else {
        focusHeading(document.querySelector<HTMLElement>('main h1'));
      }
    };
    find();
    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);

  return null;
}

/** Explains slow and lost connections instead of leaving people with a spinner. */
export function ConnectionBanner() {
  const { t, i18n } = useTranslation();
  const { status, retry } = useConnection();
  const offline = status === 'offline';
  // When offline, say how old the data on screen is: the newest answer the server gave. Only
  // listen to the cache while offline, so the whole app does not re-render on every query.
  const cache = useQueryClient().getQueryCache();
  const subscribe = useCallback(
    (changed: () => void) => (offline ? cache.subscribe(changed) : () => undefined),
    [cache, offline],
  );
  const savedAt = useSyncExternalStore(subscribe, () =>
    offline ? Math.max(0, ...cache.getAll().map((query) => query.state.dataUpdatedAt)) : 0,
  );
  if (status !== 'waking' && !offline) return null;
  return (
    // Floats above the page instead of pushing it down: it often appears after the page has
    // painted, and moving the whole page under someone's finger is worse than a card over it.
    // On narrow screens it sits above the bottom navigation.
    <div
      role="status"
      className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-xl rounded-xl border-default border-border bg-warning-soft shadow-lg lg:bottom-4"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        {offline ? (
          <WifiOff aria-hidden="true" className="size-5 shrink-0 text-warning-text" />
        ) : (
          <Zap aria-hidden="true" className="size-5 shrink-0 animate-pulse text-warning-text" />
        )}
        <p className="min-w-0 flex-1">
          <strong className="font-semibold text-warning-text">
            {offline ? t('connection.offline') : t('connection.waking')}
          </strong>{' '}
          <span className="text-text">
            {offline ? t('connection.offlineBody') : t('connection.wakingBody')}
          </span>
          {offline && savedAt > 0 && (
            <span className="block text-sm text-muted">
              {t('connection.savedAt', {
                when: relativeTime(new Date(savedAt).toISOString(), i18n.language),
              })}
            </span>
          )}
        </p>
        <Button size="sm" variant="secondary" onClick={retry}>
          {t('connection.retry')}
        </Button>
      </div>
    </div>
  );
}

/** Wraps every page: skip link, connection status, titles, focus and scroll handling. */
export function RootLayout() {
  return (
    <>
      <SkipLink />
      <ConnectionBanner />
      <RouteEffects />
      <ScrollRestoration />
      <Outlet />
    </>
  );
}
