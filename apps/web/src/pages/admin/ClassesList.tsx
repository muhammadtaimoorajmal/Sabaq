import type { AdminClass } from '@sabaq/shared';
import { Archive, ArchiveRestore } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAdminClasses, useUpdateAdminClass } from '../../api/admin';
import { ApiRequestError } from '../../api/client';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Field,
  Input,
  Select,
  Skeleton,
} from '../../components/ui';
import { errorKey } from '../../i18n';
import { relativeTime } from '../../lib/dates';
import { Pagination, useDebounced } from './admin-parts';

/** Every class, newest first, with search; admins archive and restore classes here. */
export function ClassesList() {
  const { t, i18n } = useTranslation();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'active' | 'archived' | ''>('');
  const [page, setPage] = useState(1);
  const q = useDebounced(query.trim());
  const classes = useAdminClasses({ q, status: status || undefined, page });
  const update = useUpdateAdminClass();
  const [pending, setPending] = useState<AdminClass | null>(null);
  const list = new Intl.ListFormat(i18n.language, { type: 'conjunction' });

  const confirm = () => {
    if (!pending) return;
    const archived = !pending.archivedAt;
    update.mutate(
      { id: pending.id, archived },
      {
        onSuccess: () => {
          toast.success(
            t(archived ? 'admin.classes.archived' : 'admin.classes.restored', {
              name: pending.name,
            }),
          );
          setPending(null);
        },
        onError: (error) =>
          toast.error(t(errorKey(error instanceof ApiRequestError ? error.code : undefined))),
      },
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4 rounded-xl border-default border-border bg-surface p-4">
        <Field
          id="admin-classes-search"
          label={t('admin.filters.search')}
          hint={t('admin.filters.classesHint')}
          className="min-w-56 flex-[2]"
        >
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </Field>
        <Field
          id="admin-classes-status"
          label={t('admin.filters.status')}
          className="min-w-40 flex-1"
        >
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as 'active' | 'archived' | '');
              setPage(1);
            }}
          >
            <option value="">{t('admin.filters.any')}</option>
            <option value="active">{t('admin.status.active')}</option>
            <option value="archived">{t('admin.status.archived')}</option>
          </Select>
        </Field>
      </div>

      {classes.isError && !classes.data ? (
        <Alert tone="danger" title={t('admin.classes.loadFailed')} />
      ) : !classes.data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {classes.data.items.length === 0 ? (
            <p className="text-muted">{t('admin.classes.none')}</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2" aria-busy={classes.isFetching}>
              {classes.data.items.map((cls) => (
                <li
                  key={cls.id}
                  className="flex flex-col gap-2 rounded-xl border-default border-border bg-surface p-4"
                >
                  <h2 className="flex flex-wrap items-center gap-2 text-base font-bold text-text">
                    <span className="wrap-anywhere">
                      {cls.section ? `${cls.name} · ${cls.section}` : cls.name}
                    </span>
                    {cls.archivedAt && <Badge tone="warning">{t('admin.status.archived')}</Badge>}
                  </h2>
                  <p className="text-text wrap-anywhere">
                    {[cls.program, cls.term, cls.institution].filter(Boolean).join(' · ')}
                  </p>
                  <p className="text-sm text-muted wrap-anywhere">
                    {cls.managers.length > 0
                      ? t('admin.classes.managers', { names: list.format(cls.managers) })
                      : t('admin.classes.noManagers')}
                  </p>
                  <p className="flex flex-wrap gap-x-3 text-sm text-muted">
                    <span>{t('admin.classes.members', { count: cls.memberCount })}</span>
                    <span>
                      {t('admin.classes.created', {
                        when: relativeTime(cls.createdAt, i18n.language),
                      })}
                    </span>
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="mt-auto self-start"
                    aria-label={`${t(cls.archivedAt ? 'admin.classes.restore' : 'admin.classes.archive')} ${cls.name}`}
                    onClick={() => setPending(cls)}
                  >
                    {cls.archivedAt ? (
                      <ArchiveRestore aria-hidden="true" />
                    ) : (
                      <Archive aria-hidden="true" />
                    )}
                    {t(cls.archivedAt ? 'admin.classes.restore' : 'admin.classes.archive')}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <Pagination
            page={classes.data.page}
            pageSize={classes.data.pageSize}
            total={classes.data.total}
            onPage={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title={
          pending
            ? t(pending.archivedAt ? 'admin.classes.restoreTitle' : 'admin.classes.archiveTitle', {
                name: pending.name,
              })
            : ''
        }
        body={
          pending
            ? t(pending.archivedAt ? 'admin.classes.restoreBody' : 'admin.classes.archiveBody')
            : ''
        }
        confirmLabel={
          pending ? t(pending.archivedAt ? 'admin.classes.restore' : 'admin.classes.archive') : ''
        }
        danger={!pending?.archivedAt}
        pending={update.isPending}
        onConfirm={confirm}
      />
    </div>
  );
}
