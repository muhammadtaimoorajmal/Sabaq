import type { SearchResults } from '@sabaq/shared';
import { useQuery } from '@tanstack/react-query';
import { CornerDownLeft, Search } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { type KeyboardEvent, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { api } from '../../api/client';
import { useClasses } from '../../api/classes';
import { useAuth, useCurrentUser } from '../../auth/AuthProvider';
import { useFocus } from '../../pages/notifications/focus';
import { usePreferences } from '../../preferences/PreferencesProvider';
import { Button } from '../../components/ui/Button';
import { cn } from '../../lib/cn';
import { useInstallPrompt, useShellActions } from './shell-actions';

/** One thing the palette can do: go somewhere, or act at once. */
export interface Command {
  id: string;
  label: string;
  group: string;
  /** Other words people may type for it. */
  keywords?: string;
  detail?: string | null;
  run: () => void;
}

const SEARCH_DELAY_MS = 200;
const MANAGER_ROLES = new Set(['instructor', 'class_rep']);

/**
 * Every page and every primary action, as commands. "Every primary action is reachable both from
 * the interface and from the command palette" is checked against this list.
 */
export function useCommands(): Command[] {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { update } = usePreferences();
  const focus = useFocus();
  const shell = useShellActions();
  const install = useInstallPrompt();
  const classes = useClasses().data ?? [];
  const manages = classes.some((cls) => MANAGER_ROLES.has(cls.role));
  const isAdmin = useCurrentUser().platformRole === 'admin';
  const go = (path: string) => () => void navigate(path);
  const c = (key: string) => t(`palette.commands.${key as 'today'}`);
  const groups = {
    go: t('palette.groups.go'),
    create: t('palette.groups.create'),
    actions: t('palette.groups.actions'),
  };

  const commands: (Command | false)[] = [
    { id: 'today', label: c('today'), group: groups.go, keywords: 'home dashboard', run: go('/') },
    {
      id: 'timeline',
      label: c('timeline'),
      group: groups.go,
      keywords: 'calendar month week',
      run: go('/timeline'),
    },
    {
      id: 'planner',
      label: c('planner'),
      group: groups.go,
      keywords: 'study plan schedule',
      run: go('/planner'),
    },
    {
      id: 'inbox',
      label: c('inbox'),
      group: groups.go,
      keywords: 'announcements',
      run: go('/inbox'),
    },
    { id: 'classes', label: c('classes'), group: groups.go, run: go('/classes') },
    {
      id: 'groups',
      label: c('groups'),
      group: groups.go,
      keywords: 'study partners',
      run: go('/groups'),
    },
    {
      id: 'notifications',
      label: c('notifications'),
      group: groups.go,
      keywords: 'bell alerts',
      run: go('/notifications'),
    },
    {
      id: 'workload',
      label: c('workload'),
      group: groups.go,
      keywords: 'heatmap busy',
      run: go('/workload'),
    },
    {
      id: 'settings',
      label: c('settings'),
      group: groups.go,
      keywords: 'preferences account profile',
      run: go('/settings'),
    },
    isAdmin && {
      id: 'admin',
      label: c('admin'),
      group: groups.go,
      keywords: 'admin users people accounts suspend classes archive',
      run: go('/admin'),
    },
    {
      id: 'add-task',
      label: c('addTask'),
      group: groups.create,
      keywords: 'new personal todo',
      run: go('/?new=task'),
    },
    {
      id: 'add-study-time',
      label: c('addStudyTime'),
      group: groups.create,
      keywords: 'new slot planner',
      run: go('/planner?new=slot'),
    },
    manages && {
      id: 'post-announcement',
      label: c('postAnnouncement'),
      group: groups.create,
      keywords: 'new deadline notice',
      run: go('/inbox?new=announcement'),
    },
    {
      id: 'start-group',
      label: c('startGroup'),
      group: groups.create,
      keywords: 'new study group',
      run: go('/groups?new=group'),
    },
    {
      id: 'join-class',
      label: c('joinClass'),
      group: groups.create,
      keywords: 'code',
      run: go('/join'),
    },
    { id: 'create-class', label: c('createClass'), group: groups.create, run: go('/classes/new') },
    focus.focusing
      ? {
          id: 'end-focus',
          label: c('endFocus'),
          group: groups.actions,
          keywords: 'focus mode',
          run: focus.end,
        }
      : {
          id: 'focus',
          label: c('focus'),
          group: groups.actions,
          keywords: 'focus mode do not disturb',
          run: () => toast(t('notifications.focus.started', { time: focus.start(60) })),
        },
    {
      id: 'theme-light',
      label: c('themeLight'),
      group: groups.actions,
      keywords: 'appearance',
      run: () => update({ theme: 'light' }),
    },
    {
      id: 'theme-dark',
      label: c('themeDark'),
      group: groups.actions,
      keywords: 'appearance night',
      run: () => update({ theme: 'dark' }),
    },
    {
      id: 'theme-contrast',
      label: c('themeContrast'),
      group: groups.actions,
      keywords: 'appearance',
      run: () => update({ theme: 'high-contrast' }),
    },
    {
      id: 'english',
      label: c('english'),
      group: groups.actions,
      keywords: 'language',
      run: () => update({ language: 'en' }),
    },
    {
      id: 'urdu',
      label: c('urdu'),
      group: groups.actions,
      keywords: 'language اردو',
      run: () => update({ language: 'ur' }),
    },
    {
      id: 'calendar',
      label: c('calendar'),
      group: groups.actions,
      keywords: 'ics export google outlook',
      run: go('/settings#section-calendar'),
    },
    {
      id: 'help',
      label: c('help'),
      group: groups.actions,
      keywords: 'shortcuts keyboard',
      run: shell.openHelp,
    },
    {
      id: 'tour',
      label: c('tour'),
      group: groups.actions,
      keywords: 'guide introduction',
      run: shell.startTour,
    },
    install.available && {
      id: 'install',
      label: c('install'),
      group: groups.actions,
      keywords: 'app home screen',
      run: () => void install.install(),
    },
    {
      id: 'sign-out',
      label: c('signOut'),
      group: groups.actions,
      keywords: 'log out',
      run: () => void signOut(),
    },
  ];
  return commands.filter((command): command is Command => command !== false);
}

/** Whether every word typed appears in the command's label or keywords. */
export const matches = (command: Command, query: string) => {
  const haystack =
    `${command.label} ${command.keywords ?? ''} ${command.detail ?? ''}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
};

function useDebounced(value: string, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * The command palette: type to find any page, action or item in your classes; arrow keys choose,
 * Enter opens. Built as a combobox with a listbox, so screen readers announce each option.
 */
export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50" />
        {/* Mounted only while open, so every opening starts with an empty search. */}
        {open && <PaletteContent onClose={() => onOpenChange(false)} />}
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function PaletteContent({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const commands = useCommands();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const searchFor = useDebounced(query.trim(), SEARCH_DELAY_MS);
  const search = useQuery({
    queryKey: ['search', searchFor],
    queryFn: () => api<SearchResults>(`/search?q=${encodeURIComponent(searchFor)}`),
    enabled: searchFor.length >= 2,
    staleTime: 30_000,
  });

  const options = useMemo(() => {
    const found: Command[] = commands.filter((command) => matches(command, query));
    if (query.trim().length >= 2 && search.data && searchFor === query.trim()) {
      const kinds = ['tasks', 'announcements', 'classes', 'courses', 'groups'] as const;
      for (const kind of kinds) {
        for (const hit of search.data[kind]) {
          found.push({
            id: `${kind}-${hit.id}`,
            label: hit.title,
            detail: hit.detail,
            group: t(`palette.groups.${kind}`),
            run: () => void navigate(hit.link),
          });
        }
      }
    }
    // Keep each group together, in the order the groups first appear, so the list reads (and
    // the arrow keys move) group by group.
    const order = [...new Set(found.map((command) => command.group))];
    return found
      .map((command, index) => ({ command, index }))
      .sort(
        (a, b) =>
          order.indexOf(a.command.group) - order.indexOf(b.command.group) || a.index - b.index,
      )
      .map(({ command }) => command);
  }, [commands, query, search.data, searchFor, navigate, t]);

  const grouped = useMemo(() => {
    const result: { name: string; items: { option: Command; index: number }[] }[] = [];
    options.forEach((option, index) => {
      const last = result.at(-1);
      if (last?.name === option.group) last.items.push({ option, index });
      else result.push({ name: option.group, items: [{ option, index }] });
    });
    return result;
  }, [options]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    command.run();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = options.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: active >= last ? 0 : active + 1,
      ArrowUp: active <= 0 ? last : active - 1,
      Home: 0,
      End: last,
    };
    if (event.key in moves && options.length > 0) {
      event.preventDefault();
      setActive(moves[event.key] as number);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(options[active]);
    }
  };

  const searching = search.isFetching && query.trim().length >= 2;

  return (
    <DialogPrimitive.Content
      aria-describedby={`${listId}-hint`}
      className="fixed inset-x-4 top-[10vh] z-50 mx-auto flex max-h-[75vh] max-w-xl flex-col overflow-hidden rounded-xl border-default border-border bg-surface shadow-xl focus:outline-none"
    >
      <DialogPrimitive.Title className="sr-only">{t('palette.title')}</DialogPrimitive.Title>
      <p id={`${listId}-hint`} className="sr-only">
        {t('palette.hint')}
      </p>
      <div className="flex items-center gap-2 border-b-default border-border px-4">
        <Search aria-hidden="true" className="size-5 shrink-0 text-muted" />
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={t('palette.label')}
          aria-activedescendant={options[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={t('palette.placeholder')}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="min-h-14 w-full bg-transparent text-lg text-text placeholder:text-muted focus:outline-none"
        />
      </div>
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={t('palette.title')}
        className="overflow-y-auto p-2"
      >
        {grouped.map((group, groupIndex) => (
          <div key={group.name} role="group" aria-labelledby={`${listId}-group-${groupIndex}`}>
            <p
              id={`${listId}-group-${groupIndex}`}
              role="presentation"
              className="px-3 pt-3 pb-1 text-xs font-bold tracking-wide text-muted uppercase"
            >
              {group.name}
            </p>
            {group.items.map(({ option, index }) => (
              // Keyboard users choose from the combobox (arrow keys, then Enter), which points
              // at this option with aria-activedescendant, so it needs no key handler.
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <div
                key={option.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                data-index={index}
                tabIndex={-1}
                onPointerMove={() => setActive(index)}
                onClick={() => choose(option)}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-text',
                  index === active && 'bg-primary-soft text-primary-text',
                )}
              >
                <span className="min-w-0 flex-1 wrap-anywhere">
                  {option.label}
                  {option.detail && (
                    <span className="ms-2 text-sm text-muted">{option.detail}</span>
                  )}
                </span>
                {index === active && (
                  <CornerDownLeft aria-hidden="true" className="size-4 shrink-0 rtl:-scale-x-100" />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 border-t-default border-border px-4 py-2">
        <p role="status" className="min-w-0 flex-1 text-sm text-muted">
          {searching
            ? t('palette.searching')
            : options.length === 0
              ? t('palette.empty', { query: query.trim() })
              : t('palette.results', { count: options.length })}
        </p>
        {/* Escape closes it from a keyboard; on a touch screen this is the way out. */}
        <DialogPrimitive.Close asChild>
          <Button variant="ghost" size="sm">
            {t('common.close')}
          </Button>
        </DialogPrimitive.Close>
      </div>
    </DialogPrimitive.Content>
  );
}
