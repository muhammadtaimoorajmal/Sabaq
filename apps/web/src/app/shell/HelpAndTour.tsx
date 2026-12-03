import { Compass, Lightbulb } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import {
  Button,
  Dialog,
  DialogContent,
  Kbd,
  Sheet,
  SheetContent,
  Switch,
} from '../../components/ui';
import { useSingleKeyShortcuts } from './shell-actions';

/** The two-key "go to" shortcuts: press `g`, then the letter. */
export const GO_SHORTCUTS = [
  { key: 't', path: '/', label: 'goToday' },
  { key: 'l', path: '/timeline', label: 'goTimeline' },
  { key: 'p', path: '/planner', label: 'goPlanner' },
  { key: 'i', path: '/inbox', label: 'goInbox' },
  { key: 'c', path: '/classes', label: 'goClasses' },
  { key: 'g', path: '/groups', label: 'goGroups' },
  { key: 'n', path: '/notifications', label: 'goNotifications' },
  { key: 'w', path: '/workload', label: 'goWorkload' },
  { key: 's', path: '/settings', label: 'goSettings' },
] as const;

type PageKey =
  | 'today'
  | 'timeline'
  | 'planner'
  | 'inbox'
  | 'classes'
  | 'groups'
  | 'notifications'
  | 'workload'
  | 'tasks'
  | 'settings'
  | 'admin'
  | 'other';

/** Which page's tip to show, from the address. */
export function pageOf(pathname: string): PageKey {
  if (pathname === '/') return 'today';
  const first = pathname.split('/')[1] ?? '';
  const known: PageKey[] = [
    'timeline',
    'planner',
    'inbox',
    'classes',
    'groups',
    'notifications',
    'workload',
    'tasks',
    'settings',
    'admin',
  ];
  return (known as string[]).includes(first) ? (first as PageKey) : 'other';
}

/** Help: a tip for the page being viewed, every keyboard shortcut, and the tour. */
export function HelpSheet({
  open,
  onOpenChange,
  onTour,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTour: () => void;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const [singleKeys, setSingleKeys] = useSingleKeyShortcuts();
  const row = 'flex items-center justify-between gap-3 border-b border-border py-2 last:border-b-0';
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent title={t('help.title')} description={t('help.intro')}>
        <div className="flex flex-col gap-6">
          <section aria-labelledby="help-page" className="flex flex-col gap-2">
            <h3 id="help-page" className="flex items-center gap-2 font-bold text-text">
              <Lightbulb aria-hidden="true" className="size-5 text-primary-text" />
              {t('help.onThisPage')}
            </h3>
            <p className="text-text">{t(`help.pages.${pageOf(pathname)}`)}</p>
          </section>

          <section aria-labelledby="help-keys" className="flex flex-col gap-3">
            <h3 id="help-keys" className="font-bold text-text">
              {t('help.shortcuts')}
            </h3>
            <dl className="flex flex-col">
              <div className={row}>
                <dt className="text-text">{t('help.keys.palette')}</dt>
                <dd dir="ltr">
                  <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
                </dd>
              </div>
              {singleKeys && (
                <>
                  <div className={row}>
                    <dt className="text-text">{t('help.keys.help')}</dt>
                    <dd dir="ltr">
                      <Kbd>?</Kbd>
                    </dd>
                  </div>
                  {GO_SHORTCUTS.map((shortcut) => (
                    <div key={shortcut.key} className={row}>
                      <dt className="text-text">{t(`help.keys.${shortcut.label}`)}</dt>
                      <dd dir="ltr" className="whitespace-nowrap">
                        <Kbd>g</Kbd>{' '}
                        <span className="text-sm text-muted">{t('help.keys.then')}</span>{' '}
                        <Kbd>{shortcut.key}</Kbd>
                      </dd>
                    </div>
                  ))}
                </>
              )}
            </dl>
            <Switch
              checked={singleKeys}
              onCheckedChange={setSingleKeys}
              label={t('help.singleKeys')}
              description={t('help.singleKeysHint')}
            />
          </section>

          <Button
            variant="secondary"
            className="self-start"
            onClick={() => {
              onOpenChange(false);
              onTour();
            }}
          >
            <Compass aria-hidden="true" />
            {t('help.tour')}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const TOUR_STEPS = ['today', 'navigation', 'palette', 'notifications'] as const;
/** Elements the tour points at, marked with `data-tour`. */
const TOUR_TARGETS: Record<(typeof TOUR_STEPS)[number], string> = {
  today: 'main h1',
  navigation: 'nav[aria-label]',
  palette: '[data-tour="palette"]',
  notifications: '[data-tour="notifications"]',
};

/**
 * A four-step tour in a dialog. Each step outlines what it describes on the page, without
 * moving focus away from the dialog, so it works the same with a keyboard and a screen reader.
 */
export function Tour({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState(0);
  const current = TOUR_STEPS[step] ?? 'today';
  const change = (next: boolean) => {
    // Every tour starts from the first step.
    if (!next) setStep(0);
    onOpenChange(next);
  };

  useEffect(() => {
    if (!open) return;
    const target = document.querySelector<HTMLElement>(TOUR_TARGETS[current]);
    target?.setAttribute('data-tour-highlight', '');
    target?.scrollIntoView({ block: 'nearest' });
    return () => target?.removeAttribute('data-tour-highlight');
  }, [open, current]);

  const last = step === TOUR_STEPS.length - 1;
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent
        title={t(`tour.steps.${current}.title`)}
        description={t('tour.step', { current: step + 1, total: TOUR_STEPS.length })}
      >
        <div className="flex flex-col gap-5">
          <p className="text-text">{t(`tour.steps.${current}.body`)}</p>
          <div className="flex flex-wrap justify-end gap-2">
            {step > 0 && (
              <Button variant="secondary" onClick={() => setStep(step - 1)}>
                {t('tour.back')}
              </Button>
            )}
            <Button onClick={() => (last ? change(false) : setStep(step + 1))}>
              {last ? t('tour.done') : t('tour.next')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
