import { Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useClasses } from '../../api/classes';
import { buttonVariants, Card, EmptyState, Skeleton } from '../../components/ui';
import { GroupsList } from './GroupsList';

/** Study groups across the person's classes: their own and ones to join. */
export function GroupsPage() {
  const { t } = useTranslation();
  const classes = useClasses();
  const active = classes.data ?? [];
  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-display font-bold tracking-tight text-text">{t('groups.title')}</h1>
        <p className="text-muted">{t('groups.intro')}</p>
      </header>
      {!classes.data ? (
        <Skeleton className="h-48 w-full" />
      ) : active.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Users />}
            title={t('groups.noClasses')}
            action={
              <Link to="/join" className={buttonVariants()}>
                {t('classes.joinPage.title')}
              </Link>
            }
          />
        </Card>
      ) : (
        <GroupsList classes={active} />
      )}
    </div>
  );
}
