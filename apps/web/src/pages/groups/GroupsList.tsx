import type { ClassForMember } from '@sabaq/shared';
import { Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useCourses } from '../../api/classes';
import { useClassGroups } from '../../api/groups';
import {
  Alert,
  Button,
  EmptyState,
  Field,
  Input,
  Select,
  Skeleton,
  Switch,
} from '../../components/ui';
import { useOpenFromAddress } from '../../lib/useOpenFromAddress';
import { GroupCard } from './group-parts';
import { GroupSheet } from './GroupSheet';

/**
 * A class's study groups: the person's own first, then the rest, best fit first, with filters for
 * course, words and room. On the Study groups page a class can be chosen; in a class it is fixed.
 */
export function GroupsList({
  classes,
  fixedClassId,
  headingLevel = 2,
}: {
  classes: ClassForMember[];
  fixedClassId?: string;
  headingLevel?: 2 | 3;
}) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const classId = fixedClassId ?? (params.get('class') || classes[0]?.id);
  const courseId = params.get('course') ?? '';
  const [query, setQuery] = useState('');
  const [hasRoom, setHasRoom] = useState(false);
  const [creating, setCreating] = useState(false);
  useOpenFromAddress('group', () => setCreating(true));
  const groups = useClassGroups(classId);
  const courses = useCourses(classId ?? '');
  const Heading = `h${headingLevel}` as const;

  const update = (key: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key === 'class') next.delete('course');
        return next;
      },
      { replace: true },
    );

  const words = query.trim().toLowerCase();
  const matching = (groups.data ?? []).filter(
    (group) =>
      (!courseId || group.courseId === courseId) &&
      (!words || `${group.name} ${group.topic}`.toLowerCase().includes(words)),
  );
  const mine = matching.filter((group) => group.role === 'owner' || group.role === 'member');
  const others = matching.filter(
    (group) =>
      group.role !== 'owner' &&
      group.role !== 'member' &&
      (!hasRoom || group.memberCount < group.capacity),
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end gap-4 rounded-xl border-default border-border bg-surface p-4">
        {!fixedClassId && classes.length > 1 && (
          <Field id="groups-class" label={t('groups.class')} className="min-w-48 flex-1">
            <Select value={classId} onChange={(event) => update('class', event.target.value)}>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field id="groups-course" label={t('groups.course')} className="min-w-48 flex-1">
          <Select value={courseId} onChange={(event) => update('course', event.target.value)}>
            <option value="">{t('groups.allCourses')}</option>
            {(courses.data ?? []).map((course) => (
              <option key={course.id} value={course.id}>
                {course.code} · {course.title}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="groups-search" label={t('groups.search')} className="min-w-48 flex-1">
          <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
        </Field>
        <Switch
          className="min-w-56"
          checked={hasRoom}
          onCheckedChange={setHasRoom}
          label={t('groups.hasRoom')}
        />
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" />
          {t('groups.start')}
        </Button>
      </div>

      {groups.isError && !groups.data ? (
        <Alert tone="danger" title={t('groups.loadFailed')} />
      ) : !groups.data ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          <section aria-labelledby="groups-yours" className="flex flex-col gap-3">
            <Heading id="groups-yours" className="text-xl font-bold text-text">
              {t('groups.yours')} <span className="font-normal text-muted">({mine.length})</span>
            </Heading>
            {mine.length === 0 ? (
              <p className="text-muted">{t('groups.noYours')}</p>
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {mine.map((group) => (
                  <li key={group.id}>
                    <GroupCard group={group} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="groups-find" className="flex flex-col gap-3">
            <Heading id="groups-find" className="text-xl font-bold text-text">
              {t('groups.find')} <span className="font-normal text-muted">({others.length})</span>
            </Heading>
            {others.length === 0 ? (
              <EmptyState
                icon={<Users />}
                title={t('groups.noneYet')}
                headingLevel={headingLevel === 2 ? 3 : 4}
                action={
                  <Button variant="secondary" onClick={() => setCreating(true)}>
                    {t('groups.start')}
                  </Button>
                }
              />
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {others.map((group) => (
                  <li key={group.id}>
                    <GroupCard group={group} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {creating && (
        <GroupSheet open onOpenChange={setCreating} classes={classes} initialClassId={classId} />
      )}
    </div>
  );
}
