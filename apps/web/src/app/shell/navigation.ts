import {
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  Inbox,
  type LucideIcon,
  UsersRound,
  School,
  Settings,
  ShieldCheck,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label:
    | 'nav.today'
    | 'nav.timeline'
    | 'nav.planner'
    | 'nav.inbox'
    | 'nav.classes'
    | 'nav.groups'
    | 'nav.settings'
    | 'nav.admin';
  icon: LucideIcon;
  /** Match only this exact path (for the home page). */
  end?: boolean;
  /** Shows the number of unread announcements. */
  showsUnread?: boolean;
  /** Only in the sidebar: on phones it is in the account menu, keeping the bottom bar to five. */
  wideOnly?: boolean;
  /** Only for platform admins. */
  adminOnly?: boolean;
}

/**
 * Primary destinations, in order of use. Each feature adds its item when it ships, so the
 * navigation never leads to empty placeholders. The bottom bar shows at most five.
 */
export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'nav.today', icon: CalendarCheck, end: true },
  { to: '/timeline', label: 'nav.timeline', icon: CalendarRange },
  { to: '/planner', label: 'nav.planner', icon: CalendarClock },
  { to: '/inbox', label: 'nav.inbox', icon: Inbox, showsUnread: true },
  { to: '/classes', label: 'nav.classes', icon: School },
  { to: '/groups', label: 'nav.groups', icon: UsersRound, wideOnly: true },
  { to: '/settings', label: 'nav.settings', icon: Settings, wideOnly: true },
  { to: '/admin', label: 'nav.admin', icon: ShieldCheck, wideOnly: true, adminOnly: true },
];
