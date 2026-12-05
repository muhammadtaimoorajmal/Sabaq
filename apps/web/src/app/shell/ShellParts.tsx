import {
  Bell,
  CircleHelp,
  Compass,
  LogOut,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useNavigate } from 'react-router';
import { useUnreadCount } from '../../api/announcements';
import { useNotificationCount } from '../../api/notifications';
import { useFocus } from '../../pages/notifications/focus';
import { apiAsset } from '../../api/client';
import { useAuth, useCurrentUser } from '../../auth/AuthProvider';
import {
  Avatar,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Sheet,
  SheetContent,
  SheetTrigger,
} from '../../components/ui';
import { cn } from '../../lib/cn';
import { useMediaQuery, WIDE_SCREEN } from '../../lib/useMediaQuery';
import { PreferencesPanel } from '../../preferences/PreferencesPanel';
import { NAV_ITEMS } from './navigation';
import { useShellActions } from './shell-actions';

/** The product name, linking home. */
export function Logo() {
  const { t } = useTranslation();
  return (
    <Link
      to="/"
      aria-label={t('shell.home')}
      className="inline-flex items-center gap-2 rounded-md font-bold text-text"
    >
      <svg aria-hidden="true" viewBox="0 0 64 64" className="size-8">
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <path
          d="M18 22c0-3.3 2.7-6 6-6h20v6H24v6h16c3.3 0 6 2.7 6 6v8c0 3.3-2.7 6-6 6H18v-6h22v-8H24c-3.3 0-6-2.7-6-6z"
          className="fill-primary-fg"
        />
      </svg>
      {/* The word gives way to the mark on very narrow screens; the link keeps its name. */}
      <span className="text-lg max-[24rem]:hidden">{t('common.appName')}</span>
    </Link>
  );
}

/** The way to the notification center, with the unread count (hidden during focus mode). */
export function NotificationBell() {
  const { t } = useTranslation();
  const { focusing } = useFocus();
  const count = useNotificationCount().data?.unread ?? 0;
  const shown = focusing ? 0 : count;
  return (
    <NavLink
      to="/notifications"
      data-tour="notifications"
      className={({ isActive }) =>
        cn(
          'relative inline-flex size-control items-center justify-center rounded-full text-muted hover:bg-surface-sunken hover:text-text',
          isActive && 'bg-primary-soft text-primary-text',
        )
      }
    >
      <Bell aria-hidden="true" className="size-5" />
      <span className="sr-only">
        {shown > 0 ? t('notifications.bellUnread', { count: shown }) : t('notifications.bell')}
      </span>
      {shown > 0 && (
        <span
          aria-hidden="true"
          className="absolute -end-0.5 -top-0.5 min-w-5 rounded-full bg-danger px-1 text-center text-xs leading-5 font-bold text-danger-fg"
        >
          {shown > 99 ? '99+' : shown}
        </span>
      )}
    </NavLink>
  );
}

/**
 * Below this width the header has no room for every button once text is enlarged, so display
 * settings move into the account menu instead.
 */
export const NARROW_HEADER = '(max-width: 24rem)';

/** Opens the display settings from anywhere, even before signing in. */
export function DisplaySettingsButton() {
  const { t } = useTranslation();
  return (
    <Sheet>
      <SheetTrigger asChild>
        <IconButton label={t('shell.display')} icon={<SlidersHorizontal />} />
      </SheetTrigger>
      <SheetContent title={t('preferences.title')} description={t('preferences.description')}>
        <PreferencesPanel />
      </SheetContent>
    </Sheet>
  );
}

/**
 * Settings, one tap away on phones and tablets, where the sidebar that lists it is hidden. (On the
 * narrowest screens it stays in the account menu, for room.)
 */
export function SettingsButton() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <IconButton
      label={t('nav.settings')}
      icon={<Settings />}
      onClick={() => void navigate('/settings')}
    />
  );
}

export function AccountMenu() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const shell = useShellActions();
  const narrow = useMediaQuery(NARROW_HEADER);
  const [displayOpen, setDisplayOpen] = useState(false);
  return (
    <>
      <Menu>
        <MenuTrigger asChild>
          <button
            type="button"
            className="inline-flex size-control items-center justify-center rounded-full"
          >
            {/* The name comes from this text, not an aria-label, so the visible initials never
              contradict it (WCAG 2.5.3, Label in Name). */}
            <Avatar name={user.name} src={apiAsset(user.avatarUrl)} size="sm" decorative />
            <span className="sr-only">{t('shell.account', { name: user.name })}</span>
          </button>
        </MenuTrigger>
        <MenuContent>
          <div className="px-3 py-2">
            <p className="text-xs text-muted">{t('shell.signedInAs')}</p>
            <p className="font-semibold text-text">{user.name}</p>
            <p className="truncate text-sm text-muted" dir="ltr">
              {user.email}
            </p>
          </div>
          <MenuSeparator />
          <MenuItem icon={<Settings />} onSelect={() => void navigate('/settings')}>
            {t('nav.settings')}
          </MenuItem>
          {narrow && (
            <MenuItem icon={<SlidersHorizontal />} onSelect={() => setDisplayOpen(true)}>
              {t('shell.display')}
            </MenuItem>
          )}
          {user.platformRole === 'admin' && (
            <MenuItem icon={<ShieldCheck />} onSelect={() => void navigate('/admin')}>
              {t('nav.admin')}
            </MenuItem>
          )}
          <MenuItem icon={<CircleHelp />} onSelect={shell.openHelp}>
            {t('help.title')}
          </MenuItem>
          <MenuItem icon={<Compass />} onSelect={shell.startTour}>
            {t('help.tour')}
          </MenuItem>
          <MenuItem icon={<LogOut />} onSelect={() => void signOut()}>
            {t('shell.signOut')}
          </MenuItem>
        </MenuContent>
      </Menu>
      <Sheet open={displayOpen} onOpenChange={setDisplayOpen}>
        <SheetContent title={t('preferences.title')} description={t('preferences.description')}>
          <PreferencesPanel />
        </SheetContent>
      </Sheet>
    </>
  );
}

/**
 * The main navigation: a sidebar on wide screens and a bottom bar within thumb reach on
 * phones. Only one is rendered, so assistive technology meets a single navigation landmark.
 */
export function PrimaryNavigation() {
  const { t } = useTranslation();
  const wide = useMediaQuery(WIDE_SCREEN);
  const isAdmin = useCurrentUser().platformRole === 'admin';
  const { focusing } = useFocus();
  // Focus mode hides unread counts.
  const count = useUnreadCount().data?.total ?? 0;
  const unread = focusing ? 0 : count;
  return (
    <nav
      aria-label={t('nav.label')}
      className={cn(
        wide
          ? 'sticky top-16 flex h-[calc(100dvh-4rem)] w-60 shrink-0 flex-col gap-1 border-e-default border-border p-3'
          : 'fixed inset-x-0 bottom-0 z-30 flex border-t-default border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-lg',
      )}
    >
      {NAV_ITEMS.filter((item) => (wide || !item.wideOnly) && (!item.adminOnly || isAdmin)).map(
        ({ to, label, icon: Icon, end, showsUnread }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex items-center rounded-md font-semibold text-muted transition-colors hover:text-text',
                wide
                  ? 'min-h-control gap-3 px-3'
                  : 'min-h-16 min-w-0 flex-1 flex-col justify-center gap-1 px-1 text-center text-xs break-words',
                isActive && (wide ? 'bg-primary-soft text-primary-text' : 'text-primary-text'),
              )
            }
          >
            <span className="relative">
              <Icon aria-hidden="true" className={wide ? 'size-5' : 'size-6'} />
              {showsUnread && unread > 0 && !wide && (
                <span
                  aria-hidden="true"
                  className="absolute -end-2.5 -top-1.5 min-w-5 rounded-full bg-danger px-1 text-center text-xs leading-5 font-bold text-danger-fg"
                >
                  {unread > 99 ? '99+' : unread}
                </span>
              )}
            </span>
            {t(label)}
            {showsUnread && unread > 0 && (
              <>
                {wide && (
                  <span
                    aria-hidden="true"
                    className="ms-auto min-w-6 rounded-full bg-danger px-1.5 text-center text-sm leading-6 font-bold text-danger-fg"
                  >
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
                <span className="sr-only"> {t('nav.unread', { count: unread })}</span>
              </>
            )}
          </NavLink>
        ),
      )}
    </nav>
  );
}
