import { CalendarPlus, Copy, Download, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ApiRequestError } from '../../api/client';
import { useCalendarAddress, useRenewCalendar, useTurnOffCalendar } from '../../api/calendar';
import {
  Alert,
  Button,
  buttonVariants,
  ConfirmDialog,
  Field,
  Input,
  Skeleton,
} from '../../components/ui';
import { errorKey } from '../../i18n';
import { copyText } from '../../lib/clipboard';

/**
 * Calendar export: a private subscription address that Google Calendar, Outlook and Apple
 * Calendar keep up to date by themselves, with a one-off download for everything else.
 */
export function CalendarSettings() {
  const { t } = useTranslation();
  const address = useCalendarAddress();
  const renew = useRenewCalendar();
  const turnOff = useTurnOffCalendar();
  const [confirmRenew, setConfirmRenew] = useState(false);

  if (address.isError && !address.data)
    return <Alert tone="danger" title={t('calendar.loadFailed')} />;
  if (!address.data) return <Skeleton className="h-24 w-full" />;

  const url = address.data.url;
  const failed = (error: Error) =>
    toast.error(t(errorKey(error instanceof ApiRequestError ? error.code : undefined)));

  if (!url)
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-text">{t('calendar.intro')}</p>
        <p className="text-muted">{t('calendar.off')}</p>
        <Button
          loading={renew.isPending}
          onClick={() => renew.mutate(undefined, { onError: failed })}
        >
          <CalendarPlus aria-hidden="true" />
          {t('calendar.turnOn')}
        </Button>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-text">{t('calendar.intro')}</p>
      <Field id="calendar-address" label={t('calendar.address')} hint={t('calendar.addressHint')}>
        <Input readOnly dir="ltr" value={url} onFocus={(event) => event.currentTarget.select()} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          onClick={() =>
            void copyText(url).then((ok) =>
              ok ? toast.success(t('calendar.copied')) : toast.error(t('calendar.copyFailed')),
            )
          }
        >
          <Copy aria-hidden="true" />
          {t('calendar.copy')}
        </Button>
        <a href={url} download="sabaq.ics" className={buttonVariants({ variant: 'secondary' })}>
          <Download aria-hidden="true" />
          {t('calendar.download')}
        </a>
        <Button variant="secondary" onClick={() => setConfirmRenew(true)}>
          <RefreshCw aria-hidden="true" />
          {t('calendar.renew')}
        </Button>
        <Button
          variant="ghost"
          loading={turnOff.isPending}
          onClick={() =>
            turnOff.mutate(undefined, {
              onSuccess: () => toast.success(t('calendar.turnedOff')),
              onError: failed,
            })
          }
        >
          {t('calendar.turnOff')}
        </Button>
      </div>
      <ConfirmDialog
        open={confirmRenew}
        onOpenChange={setConfirmRenew}
        title={t('calendar.renewTitle')}
        body={t('calendar.renewBody')}
        confirmLabel={t('calendar.renew')}
        pending={renew.isPending}
        onConfirm={() =>
          renew.mutate(undefined, {
            onSuccess: () => {
              setConfirmRenew(false);
              toast.success(t('calendar.renewed'));
            },
            onError: failed,
          })
        }
      />
    </div>
  );
}
