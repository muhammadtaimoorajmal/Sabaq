import type { AdminUser, AdminUserUpdate, PlatformRole } from '@sabaq/shared';
import { Ban, MoreVertical, ShieldCheck, ShieldOff, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAdminUsers, useUpdateAdminUser } from '../../api/admin';
import { ApiRequestError } from '../../api/client';
import { useCurrentUser } from '../../auth/AuthProvider';
import {
  Alert,
  Badge,
  ConfirmDialog,
  Field,
  IconButton,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Select,
  Skeleton,
} from '../../components/ui';
import { errorKey } from '../../i18n';
import { relativeTime } from '../../lib/dates';
import { Pagination, useDebounced } from './admin-parts';

type Change = 'makeAdmin' | 'removeAdmin' | 'suspend' | 'unsuspend';

const UPDATES: Record<Change, AdminUserUpdate> = {
  makeAdmin: { platformRole: 'admin' },
  removeAdmin: { platformRole: 'user' },
  suspend: { suspended: true },
  unsuspend: { suspended: false },
};

/** Accounts, newest first, with search and filters; admins change roles and suspend here. */
export function PeopleList() {
  const { t, i18n } = useTranslation();
  const me = useCurrentUser();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<PlatformRole | ''>('');
  const [status, setStatus] = useState<'active' | 'suspended' | ''>('');
  const [page, setPage] = useState(1);
  const q = useDebounced(query.trim());
  const users = useAdminUsers({
    q,
    role: role || undefined,
    status: status || undefined,
    page,
  });
  const update = useUpdateAdminUser();
  const [pending, setPending] = useState<{ change: Change; user: AdminUser } | null>(null);

  const confirm = () => {
    if (!pending) return;
    const { change, user } = pending;
    update.mutate(
      { id: user.id, update: UPDATES[change] },
      {
        onSuccess: () => {
          toast.success(t(`admin.people.done.${change}`, { name: user.name }));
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
          id="admin-people-search"
          label={t('admin.filters.search')}
          hint={t('admin.filters.peopleHint')}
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
        <Field id="admin-people-role" label={t('admin.filters.role')} className="min-w-40 flex-1">
          <Select
            value={role}
            onChange={(event) => {
              setRole(event.target.value as PlatformRole | '');
              setPage(1);
            }}
          >
            <option value="">{t('admin.filters.any')}</option>
            <option value="user">{t('admin.roles.user')}</option>
            <option value="admin">{t('admin.roles.admin')}</option>
          </Select>
        </Field>
        <Field
          id="admin-people-status"
          label={t('admin.filters.status')}
          className="min-w-40 flex-1"
        >
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as 'active' | 'suspended' | '');
              setPage(1);
            }}
          >
            <option value="">{t('admin.filters.any')}</option>
            <option value="active">{t('admin.status.active')}</option>
            <option value="suspended">{t('admin.status.suspended')}</option>
          </Select>
        </Field>
      </div>

      {users.isError && !users.data ? (
        <Alert tone="danger" title={t('admin.people.loadFailed')} />
      ) : !users.data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <>
          {users.data.items.length === 0 ? (
            <p className="text-muted">{t('admin.people.none')}</p>
          ) : (
            <ul className="flex flex-col gap-3" aria-busy={users.isFetching}>
              {users.data.items.map((user) => {
                const isMe = user.id === me.id;
                const isAdmin = user.platformRole === 'admin';
                return (
                  <li
                    key={user.id}
                    className="flex flex-wrap items-start gap-3 rounded-xl border-default border-border bg-surface p-4"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <h2 className="flex flex-wrap items-center gap-2 text-base font-bold text-text">
                        <span className="wrap-anywhere">{user.name}</span>
                        {isMe && <Badge tone="primary">{t('admin.people.you')}</Badge>}
                        {isAdmin && (
                          <Badge tone="primary" icon={<ShieldCheck />}>
                            {t('admin.roles.admin')}
                          </Badge>
                        )}
                        {user.suspendedAt && (
                          <Badge tone="danger" icon={<Ban />}>
                            {t('admin.status.suspended')}
                          </Badge>
                        )}
                      </h2>
                      <p className="text-text wrap-anywhere" dir="ltr">
                        {user.email}
                      </p>
                      <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
                        <span>{t('admin.people.classes', { count: user.classCount })}</span>
                        <span>
                          {t('admin.people.joined', {
                            when: relativeTime(user.createdAt, i18n.language),
                          })}
                        </span>
                        <span>
                          {user.lastLoginAt
                            ? t('admin.people.lastSeen', {
                                when: relativeTime(user.lastLoginAt, i18n.language),
                              })
                            : t('admin.people.neverSignedIn')}
                        </span>
                        {!user.emailVerified && <span>{t('admin.people.unverified')}</span>}
                      </p>
                    </div>
                    {!isMe && (
                      <Menu>
                        <MenuTrigger asChild>
                          <IconButton
                            label={t('admin.people.actions', { name: user.name })}
                            icon={<MoreVertical />}
                          />
                        </MenuTrigger>
                        <MenuContent>
                          <MenuItem
                            icon={isAdmin ? <ShieldOff /> : <ShieldCheck />}
                            onSelect={() =>
                              setPending({ change: isAdmin ? 'removeAdmin' : 'makeAdmin', user })
                            }
                          >
                            {t(isAdmin ? 'admin.people.removeAdmin' : 'admin.people.makeAdmin')}
                          </MenuItem>
                          <MenuItem
                            icon={user.suspendedAt ? <UserCheck /> : <Ban />}
                            danger={!user.suspendedAt}
                            onSelect={() =>
                              setPending({
                                change: user.suspendedAt ? 'unsuspend' : 'suspend',
                                user,
                              })
                            }
                          >
                            {t(
                              user.suspendedAt ? 'admin.people.unsuspend' : 'admin.people.suspend',
                            )}
                          </MenuItem>
                        </MenuContent>
                      </Menu>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination
            page={users.data.page}
            pageSize={users.data.pageSize}
            total={users.data.total}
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
            ? t(`admin.people.confirm.${pending.change}Title`, { name: pending.user.name })
            : ''
        }
        body={pending ? t(`admin.people.confirm.${pending.change}Body`) : ''}
        confirmLabel={pending ? t(`admin.people.${pending.change}`) : ''}
        danger={pending?.change === 'suspend' || pending?.change === 'removeAdmin'}
        pending={update.isPending}
        onConfirm={confirm}
      />
    </div>
  );
}
