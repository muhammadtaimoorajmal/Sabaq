import { numberFormat } from '@sabaq/shared';
import type { ParseKeys } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useAdminOverview } from '../../api/admin';
import { Alert, Card, Skeleton } from '../../components/ui';

type Figure = [label: ParseKeys, value: number];

function Figures({ id, title, figures }: { id: string; title: ParseKeys; figures: Figure[] }) {
  const { t, i18n } = useTranslation();
  const format = numberFormat(i18n.language);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-xl font-bold text-text">
        {t(title)}
      </h2>
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3">
        {figures.map(([label, value]) => (
          <Card key={label} className="flex flex-col-reverse gap-1">
            <dt className="text-muted">{t(label)}</dt>
            <dd className="text-display font-bold text-text tabular-nums">
              {format.format(value)}
            </dd>
          </Card>
        ))}
      </dl>
    </section>
  );
}

/** Platform figures: people first, then classes and what is in them. */
export function AdminOverview() {
  const overview = useAdminOverview();
  const { t } = useTranslation();
  if (overview.isError && !overview.data) {
    return <Alert tone="danger" title={t('admin.overview.loadFailed')} />;
  }
  if (!overview.data) return <Skeleton className="h-64 w-full" />;
  const { users, classes, announcements, tasks, groups } = overview.data;
  return (
    <div className="flex flex-col gap-8">
      <Figures
        id="admin-people"
        title="admin.overview.people"
        figures={[
          ['admin.overview.usersTotal', users.total],
          ['admin.overview.verified', users.verified],
          ['admin.overview.newThisWeek', users.newThisWeek],
          ['admin.overview.activeThisWeek', users.activeThisWeek],
          ['admin.overview.admins', users.admins],
          ['admin.overview.suspended', users.suspended],
        ]}
      />
      <Figures
        id="admin-content"
        title="admin.overview.content"
        figures={[
          ['admin.overview.classes', classes.total],
          ['admin.overview.archived', classes.archived],
          ['admin.overview.announcements', announcements],
          ['admin.overview.tasks', tasks],
          ['admin.overview.groups', groups],
        ]}
      />
    </div>
  );
}
