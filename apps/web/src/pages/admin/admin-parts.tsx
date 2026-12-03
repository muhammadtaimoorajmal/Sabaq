import { numberFormat } from '@sabaq/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui';

/** A value that follows `value` once it has stopped changing for `delay` milliseconds. */
export function useDebounced<Value>(value: Value, delay = 300): Value {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * "26–50 of 112" with previous and next buttons. The count is a live region, so moving between
 * pages or filtering is announced.
 */
export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const format = numberFormat(i18n.language);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const last = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav aria-label={t('admin.pages.label')} className="flex flex-wrap items-center gap-3">
      <p role="status" className="me-auto text-muted">
        {t('admin.pages.showing', {
          from: format.format(from),
          to: format.format(to),
          total: format.format(total),
        })}
      </p>
      <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft aria-hidden="true" className="rtl:-scale-x-100" />
        {t('admin.pages.previous')}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={page >= last}
        onClick={() => onPage(page + 1)}
      >
        {t('admin.pages.next')}
        <ChevronRight aria-hidden="true" className="rtl:-scale-x-100" />
      </Button>
    </nav>
  );
}
