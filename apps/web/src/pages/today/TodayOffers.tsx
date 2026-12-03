import { Compass, Download } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useShellActions, useInstallPrompt } from '../../app/shell/shell-actions';
import { Button, Card } from '../../components/ui';

/** A dismissal remembered on this device; without storage it lasts until the page reloads. */
function useDismissed(key: string): [boolean, () => void] {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(key) === 'dismissed';
    } catch {
      return false;
    }
  });
  const dismiss = () => {
    try {
      window.localStorage.setItem(key, 'dismissed');
    } catch {
      // Remembered for this visit only.
    }
    setDismissed(true);
  };
  return [dismissed, dismiss];
}

function OfferCard({
  id,
  icon,
  title,
  body,
  actions,
}: {
  id: string;
  icon: ReactNode;
  title: string;
  body: string;
  actions: ReactNode;
}) {
  return (
    <Card
      role="region"
      aria-labelledby={id}
      className="flex flex-wrap items-center gap-4 [&>svg]:size-6 [&>svg]:shrink-0 [&>svg]:text-primary-text"
    >
      {icon}
      <div className="min-w-48 flex-1">
        <h2 id={id} className="font-bold text-text">
          {title}
        </h2>
        <p className="text-muted">{body}</p>
      </div>
      <div className="flex flex-wrap gap-2">{actions}</div>
    </Card>
  );
}

/** Offers the four-step tour once, until it is taken or put off. */
export function TourOffer() {
  const { t } = useTranslation();
  const { startTour } = useShellActions();
  const [dismissed, dismiss] = useDismissed('sabaq.tourOffer');
  if (dismissed) return null;
  return (
    <OfferCard
      id="tour-offer"
      icon={<Compass aria-hidden="true" />}
      title={t('tour.offerTitle')}
      body={t('tour.offerBody')}
      actions={
        <>
          <Button
            size="sm"
            onClick={() => {
              dismiss();
              startTour();
            }}
          >
            {t('tour.start')}
          </Button>
          <Button size="sm" variant="ghost" onClick={dismiss}>
            {t('tour.notNow')}
          </Button>
        </>
      }
    />
  );
}

/** Offers to install Sabaq as an app, where the browser supports it and it is not installed. */
export function InstallOffer() {
  const { t } = useTranslation();
  const { available, install } = useInstallPrompt();
  const [dismissed, dismiss] = useDismissed('sabaq.installOffer');
  if (!available || dismissed) return null;
  return (
    <OfferCard
      id="install-offer"
      icon={<Download aria-hidden="true" />}
      title={t('install.title')}
      body={t('install.body')}
      actions={
        <>
          <Button
            size="sm"
            onClick={() =>
              void install().then((accepted) => {
                if (accepted) toast.success(t('install.installed'));
              })
            }
          >
            {t('install.action')}
          </Button>
          <Button size="sm" variant="ghost" onClick={dismiss}>
            {t('tour.notNow')}
          </Button>
        </>
      }
    />
  );
}
