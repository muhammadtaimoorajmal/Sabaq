import { ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useCurrentUser } from '../../auth/AuthProvider';
import { EmptyState, Tab, TabList, TabPanel, Tabs } from '../../components/ui';
import { AdminOverview } from './AdminOverview';
import { ClassesList } from './ClassesList';
import { PeopleList } from './PeopleList';

const TABS = ['overview', 'people', 'classes'] as const;
type AdminTab = (typeof TABS)[number];

/**
 * The admin console: figures, people and classes, one tab each, kept in the address
 * (`?tab=people`) so a view can be shared and survives a reload. Only admins see it; the API
 * checks again on every request.
 */
export function AdminPage() {
  const { t } = useTranslation();
  const user = useCurrentUser();
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: AdminTab = (TABS as readonly string[]).includes(requested ?? '')
    ? (requested as AdminTab)
    : 'overview';

  if (user.platformRole !== 'admin') {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-display font-bold tracking-tight text-text">{t('admin.title')}</h1>
        <EmptyState icon={<ShieldAlert />} title={t('admin.notAllowed')} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-display font-bold tracking-tight text-text">{t('admin.title')}</h1>
        <p className="text-muted">{t('admin.intro')}</p>
      </div>
      <Tabs
        value={tab}
        onValueChange={(value) =>
          setParams(
            (current) => {
              const next = new URLSearchParams(current);
              if (value === 'overview') next.delete('tab');
              else next.set('tab', value);
              return next;
            },
            { replace: true },
          )
        }
      >
        <TabList label={t('admin.tabs.label')}>
          {TABS.map((value) => (
            <Tab key={value} value={value}>
              {t(`admin.tabs.${value}`)}
            </Tab>
          ))}
        </TabList>
        <TabPanel value="overview">
          <AdminOverview />
        </TabPanel>
        <TabPanel value="people">
          <PeopleList />
        </TabPanel>
        <TabPanel value="classes">
          <ClassesList />
        </TabPanel>
      </Tabs>
    </div>
  );
}
