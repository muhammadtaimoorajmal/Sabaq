import {
  addDays,
  type AgendaSession,
  type AgendaTask,
  dayKeyOf,
  durationMinutes,
  instantAt,
  minuteOfDay,
  plannedMinutesByTask,
  type StudySlot,
} from '@sabaq/shared';
import { ChevronLeft, ChevronRight, GripVertical, Plus, Redo2, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { useAgenda } from '../../api/agenda';
import { ApiRequestError } from '../../api/client';
import { usePlannerMutations, usePlannerSlots } from '../../api/planner';
import { useCurrentUser } from '../../auth/AuthProvider';
import {
  Alert,
  Button,
  CourseTag,
  IconButton,
  SegmentedControl,
  Skeleton,
} from '../../components/ui';
import { formatDay, startOfWeek, todayKey, useNow, weekRange } from '../../lib/calendar';
import { formatWhen } from '../../lib/dates';
import { type Step, useHistory } from '../../lib/history';
import { useMediaQuery, WIDE_SCREEN } from '../../lib/useMediaQuery';
import { useOpenFromAddress } from '../../lib/useOpenFromAddress';
import { clockTime } from '../agenda/AgendaItems';
import type { DisplaySettings } from '../announcements/meta';
import { formatDuration } from './planner-format';
import { SlotSheet, type SlotValues } from './SlotSheet';
import { type ChangeKind, type SlotChange, TASK_DRAG_TYPE, WeekGrid } from './WeekGrid';

const DEFAULT_LENGTH = 60;
/** Tasks listed before "Show all", so the week stays near the top on phones. */
/** Tasks listed before "Show all": fewer on phones, so the day itself is close to the top. */
const WORK_SHOWN = { wide: 5, narrow: 2 };
const KEYS_ID = 'planner-keys';

type SlotFields = Pick<StudySlot, 'title' | 'taskId' | 'start' | 'end'>;
const fieldsOf = ({ title, taskId, start, end }: SlotFields): SlotFields => ({
  title,
  taskId,
  start,
  end,
});

/**
 * The weekly planner: reserve time for work by dragging tasks into the week, or entirely with the
 * keyboard. Classes show behind the plan and clashes are named; every change can be undone.
 */
export function PlannerPage() {
  const { t, i18n } = useTranslation();
  const user = useCurrentUser();
  const now = useNow();
  const wide = useMediaQuery(WIDE_SCREEN);
  const { timeZone, timeFormat, weekStartsOn } = user.preferences;
  const display: DisplaySettings = { language: i18n.language, timeZone, timeFormat };
  const today = todayKey(timeZone, now);
  const [params, setParams] = useSearchParams();
  const requested = params.get('week');
  const weekStart = startOfWeek(
    requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) ? requested : today,
    weekStartsOn,
  );
  const week = weekRange(weekStart, weekStartsOn);
  const [phoneDay, setPhoneDay] = useState<string | null>(null);
  const shownDay =
    phoneDay && week.days.includes(phoneDay)
      ? phoneDay
      : week.days.includes(today)
        ? today
        : weekStart;

  const slotsQuery = usePlannerSlots(week.from, week.to);
  const agenda = useAgenda(week.from, addDays(week.from, 20));
  const { create, update, remove } = usePlannerMutations();
  const history = useHistory();
  const aliases = useRef(new Map<string, string>());
  const focusSlot = useRef<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [showAllWork, setShowAllWork] = useState(false);
  const workShown = wide ? WORK_SHOWN.wide : WORK_SHOWN.narrow;
  const scroller = useRef<HTMLDivElement>(null);
  const [sheet, setSheet] = useState<
    | { mode: 'add'; values: SlotValues }
    | { mode: 'edit'; slot: StudySlot; values: SlotValues }
    | null
  >(null);

  const slots = slotsQuery.data ?? [];
  const sessions = (agenda.data?.sessions ?? []).filter((session) =>
    week.days.includes(session.day),
  );
  const tasks = (agenda.data?.tasks ?? []).filter(
    (task) => task.completedAt === null && task.dueAt >= now.toISOString(),
  );
  const planned = plannedMinutesByTask(slots);

  /** A slot recreated by undo or redo gets a new id; older steps follow it. */
  const resolve = (id: string) => {
    let current = id;
    while (aliases.current.has(current)) current = aliases.current.get(current) as string;
    return current;
  };

  useEffect(() => {
    const id = focusSlot.current;
    if (!id) return;
    const element = document.querySelector<HTMLElement>(`[data-slot="${resolve(id)}"]`);
    if (element) {
      element.focus();
      focusSlot.current = null;
    }
  });

  const classLabel = (session: AgendaSession) =>
    t('planner.classLabel', {
      course: session.course.code,
      kind: t(`classes.courses.kinds.${session.kind}`),
    });
  const describe = (range: { start: string; end: string }) =>
    `${formatDay(dayKeyOf(range.start, timeZone), i18n.language)}, ${t('planner.time', {
      start: clockTime(range.start, display),
      end: clockTime(range.end, display),
    })}`;
  const failed = (error: unknown) => {
    toast.error(
      error instanceof ApiRequestError && error.code === 'network'
        ? t('agenda.offlineChange')
        : t('planner.saveFailed'),
    );
  };

  // ---- Changes, each recorded for undo -----------------------------------------------------

  const createSlot = async (fields: SlotFields) => {
    const created = await create.mutateAsync(fields);
    return created.id;
  };

  // Each change is saved, then recorded, as one tracked task: an undo pressed meanwhile waits.
  const add = (fields: SlotFields) =>
    history.track(
      (async () => {
        try {
          let id = await createSlot(fields);
          focusSlot.current = id;
          setAnnouncement(t('planner.moved', { title: fields.title, ...whenOf(fields) }));
          history.record({
            label: t('planner.actions.add', { title: fields.title }),
            undo: async () => {
              await remove.mutateAsync(resolve(id));
            },
            redo: async () => {
              const next = await createSlot(fields);
              aliases.current.set(id, next);
              id = next;
            },
          });
        } catch (error) {
          failed(error);
        }
      })(),
    );

  const change = (slot: StudySlot, next: Partial<SlotFields>, kind: ChangeKind | 'edit') => {
    const before = fieldsOf(slot);
    const after = { ...before, ...next };
    focusSlot.current = slot.id;
    const day = dayKeyOf(after.start, timeZone);
    if (week.days.includes(day)) setPhoneDay(day);
    setAnnouncement(t('planner.moved', { title: after.title, ...whenOf(after) }));
    void history.track(
      (async () => {
        try {
          await update.mutateAsync({ id: slot.id, change: next });
          history.record({
            label: t(`planner.actions.${kind}`, { title: after.title }),
            undo: async () => {
              await update.mutateAsync({ id: resolve(slot.id), change: before });
            },
            redo: async () => {
              await update.mutateAsync({ id: resolve(slot.id), change: next });
            },
          });
        } catch (error) {
          failed(error);
        }
      })(),
    );
  };

  const removeSlot = (slot: StudySlot) => {
    const fields = fieldsOf(slot);
    setAnnouncement(t('planner.deleted', { title: slot.title }));
    void history.track(
      (async () => {
        try {
          await remove.mutateAsync(slot.id);
          let id = slot.id;
          history.record({
            label: t('planner.actions.remove', { title: slot.title }),
            undo: async () => {
              const next = await createSlot(fields);
              aliases.current.set(id, next);
              id = next;
              focusSlot.current = next;
            },
            redo: async () => {
              await remove.mutateAsync(resolve(id));
            },
          });
        } catch (error) {
          failed(error);
        }
      })(),
    );
  };

  const whenOf = (range: { start: string; end: string }) => {
    const [day = '', time = ''] = [
      formatDay(dayKeyOf(range.start, timeZone), i18n.language),
      t('planner.time', {
        start: clockTime(range.start, display),
        end: clockTime(range.end, display),
      }),
    ];
    return { day, time };
  };

  const runHistory = async (direction: 'undo' | 'redo') => {
    try {
      const step: Step | null = await (direction === 'undo' ? history.undo() : history.redo());
      if (!step) return;
      const message = t(direction === 'undo' ? 'planner.undone' : 'planner.redone', {
        action: step.label,
      });
      setAnnouncement(message);
      toast(message);
    } catch (error) {
      failed(error);
    }
  };

  // Ctrl+Z and Ctrl+Y (or Ctrl+Shift+Z), except while typing in a field.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest('input, textarea, select, [contenteditable="true"], [role="dialog"]'))
        return;
      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey) {
        event.preventDefault();
        void runHistory('undo');
      } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
        event.preventDefault();
        void runHistory('redo');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- The sheet ----------------------------------------------------------------------------

  const nextFreeMinute = () => {
    const minute = minuteOfDay(now, timeZone);
    return Math.min(22 * 60, Math.ceil((minute + 1) / 60) * 60);
  };
  const openAdd = (task?: AgendaTask) =>
    setSheet({
      mode: 'add',
      values: {
        title: task?.title ?? '',
        taskId: task?.id ?? null,
        day: shownDay < today && week.days.includes(today) ? today : shownDay,
        minute: shownDay === today ? nextFreeMinute() : 17 * 60,
        length: DEFAULT_LENGTH,
      },
    });
  useOpenFromAddress('slot', () => openAdd(), Boolean(slotsQuery.data));
  const openEdit = (slot: StudySlot) =>
    setSheet({
      mode: 'edit',
      slot,
      values: {
        title: slot.title,
        taskId: slot.taskId,
        day: dayKeyOf(slot.start, timeZone),
        minute: minuteOfDay(slot.start, timeZone),
        length: durationMinutes(slot),
      },
    });
  const fromValues = (values: SlotValues): SlotFields => {
    const start = instantAt(values.day, values.minute, timeZone);
    return {
      title: values.title,
      taskId: values.taskId,
      start: start.toISOString(),
      end: new Date(start.getTime() + values.length * 60_000).toISOString(),
    };
  };

  const dropTask = (taskId: string, day: string, minute: number) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    const start = instantAt(day, minute, timeZone);
    void add({
      title: task.title,
      taskId,
      start: start.toISOString(),
      end: new Date(start.getTime() + DEFAULT_LENGTH * 60_000).toISOString(),
    });
  };

  const earliest = Math.min(
    7,
    ...[...slots.map((slot) => slot.start), ...sessions.map((session) => session.startsAt)]
      .filter((start) => week.days.includes(dayKeyOf(start, timeZone)))
      .map((start) => Math.floor(minuteOfDay(start, timeZone) / 60)),
  );

  // Open the grid at the first planned block of the days shown, or an hour before now.
  const visibleDays = wide ? week.days : [shownDay];
  const firstMinute = Math.min(
    ...slots
      .filter((slot) => visibleDays.includes(dayKeyOf(slot.start, timeZone)))
      .map((slot) => minuteOfDay(slot.start, timeZone)),
    visibleDays.includes(today) ? minuteOfDay(now, timeZone) - 60 : 8 * 60,
  );
  const scrollKey = `${visibleDays.join()}|${slotsQuery.data ? 'ready' : 'loading'}`;
  const scrolledFor = useRef('');
  useEffect(() => {
    if (!slotsQuery.data || scrolledFor.current === scrollKey) return;
    scrolledFor.current = scrollKey;
    if (scroller.current) {
      scroller.current.scrollTop = Math.max(0, firstMinute - earliest * 60 - 30);
    }
  });

  const goTo = (day: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (day) next.set('week', day);
        else next.delete('week');
        return next;
      },
      { replace: true },
    );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-display font-bold tracking-tight text-text">{t('planner.title')}</h1>
          <p className="text-muted">{t('planner.intro')}</p>
        </div>
        <Button onClick={() => openAdd()}>
          <Plus aria-hidden="true" />
          {t('planner.add')}
        </Button>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <IconButton
          label={t('planner.previous')}
          icon={<ChevronLeft className="rtl:rotate-180" />}
          onClick={() => goTo(addDays(weekStart, -7))}
        />
        <Button variant="secondary" size="sm" onClick={() => goTo(null)}>
          {t('planner.thisWeek')}
        </Button>
        <IconButton
          label={t('planner.next')}
          icon={<ChevronRight className="rtl:rotate-180" />}
          onClick={() => goTo(addDays(weekStart, 7))}
        />
        <h2 className="ms-2 font-semibold text-text" aria-live="polite">
          {t('planner.week', { day: formatDay(weekStart, i18n.language) })}
        </h2>
        <div className="ms-auto flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={!history.nextUndo}
            aria-label={
              history.nextUndo
                ? t('planner.undoLabel', { action: history.nextUndo.label })
                : t('planner.undo')
            }
            onClick={() => void runHistory('undo')}
          >
            <Undo2 aria-hidden="true" className="rtl:-scale-x-100" />
            {t('planner.undo')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!history.nextRedo}
            aria-label={
              history.nextRedo
                ? t('planner.redoLabel', { action: history.nextRedo.label })
                : t('planner.redo')
            }
            onClick={() => void runHistory('redo')}
          >
            <Redo2 aria-hidden="true" className="rtl:-scale-x-100" />
            {t('planner.redo')}
          </Button>
        </div>
      </div>

      <details className="rounded-lg border-default border-border bg-surface p-3">
        <summary className="cursor-pointer font-semibold text-text">
          {t('planner.keysTitle')}
        </summary>
        <p id={KEYS_ID} className="mt-2 text-sm text-muted">
          {t('planner.keys')}
        </p>
      </details>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        <section
          aria-labelledby="planner-unplanned"
          className="flex flex-col gap-3 rounded-xl border-default border-border bg-surface p-4 lg:sticky lg:top-20 lg:w-72"
        >
          <h2 id="planner-unplanned" className="font-bold text-text">
            {t('planner.unplanned')}
          </h2>
          <p className="text-sm text-muted">{t('planner.unplannedIntro')}</p>
          {tasks.length === 0 ? (
            <p className="text-muted">{t('planner.nothingToPlan')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {tasks.slice(0, showAllWork ? 20 : workShown).map((task) => {
                const minutes = planned.get(task.id) ?? 0;
                return (
                  // Dragging is a shortcut for mouse users; the Plan button does the same.
                  // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
                  <li
                    key={task.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData(TASK_DRAG_TYPE, task.id);
                      event.dataTransfer.setData('text/plain', task.title);
                      event.dataTransfer.effectAllowed = 'copy';
                    }}
                    className="flex items-start gap-2 rounded-lg border-default border-border bg-surface p-2 pointer-fine:cursor-grab"
                  >
                    <GripVertical
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-muted pointer-coarse:hidden"
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="font-semibold text-text wrap-anywhere">{task.title}</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                        {task.course && (
                          <CourseTag code={task.course.code} color={task.course.color} />
                        )}
                        {t('planner.dueOn', {
                          when: formatWhen(task.dueAt, i18n.language, timeZone, timeFormat, now),
                        })}
                      </span>
                      <span className="text-xs text-muted">
                        {minutes > 0
                          ? t('planner.planned', { time: formatDuration(minutes, t) })
                          : t('planner.notPlanned')}
                      </span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      aria-label={t('planner.planTask', { title: task.title })}
                      onClick={() => openAdd(task)}
                    >
                      {t('planner.plan')}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          {tasks.length > workShown && (
            <Button
              variant="ghost"
              size="sm"
              className="self-start"
              aria-expanded={showAllWork}
              onClick={() => setShowAllWork((current) => !current)}
            >
              {showAllWork
                ? t('planner.showFewer')
                : t('planner.showAll', { count: Math.min(tasks.length, 20) })}
            </Button>
          )}
        </section>

        <section aria-label={t('planner.title')} className="flex min-w-0 flex-1 flex-col gap-3">
          {!wide && (
            <SegmentedControl
              legend={t('planner.dayPicker')}
              value={shownDay}
              onValueChange={setPhoneDay}
              options={week.days.map((day) => ({
                value: day,
                label: `${formatDay(day, i18n.language, { weekday: 'short' })} ${Number(day.slice(8))}`,
              }))}
            />
          )}
          {slotsQuery.isError && !slotsQuery.data ? (
            <Alert tone="danger" title={t('planner.loadFailed')} />
          ) : !slotsQuery.data ? (
            <Skeleton className="h-96 w-full" />
          ) : (
            // Focusable so the week can be scrolled with the keyboard even before anything is planned.
            <div
              ref={scroller}
              // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={0}
              role="group"
              aria-label={t('planner.week', { day: formatDay(weekStart, i18n.language) })}
              className="max-h-[70vh] overflow-auto rounded-xl border-default border-border bg-canvas p-2"
            >
              <WeekGrid
                days={wide ? week.days : [shownDay]}
                slots={slots}
                sessions={sessions}
                startHour={earliest}
                today={today}
                now={now}
                display={display}
                describedBy={KEYS_ID}
                onChange={(slot, next: SlotChange, kind) => change(slot, next, kind)}
                onOpen={openEdit}
                onRemove={removeSlot}
                onDropTask={dropTask}
                classLabel={classLabel}
              />
            </div>
          )}
        </section>
      </div>

      {sheet && (
        <SlotSheet
          open
          onOpenChange={(open) => !open && setSheet(null)}
          mode={sheet.mode}
          initial={sheet.values}
          tasks={tasks}
          timeZone={timeZone}
          classesOn={(agenda.data?.sessions ?? [])
            .filter((session) => session.status !== 'cancelled')
            .map((session) => ({
              start: session.startsAt,
              end: session.endsAt,
              label: `${classLabel(session)} (${describe({ start: session.startsAt, end: session.endsAt })})`,
            }))}
          onSave={(values) => {
            const fields = fromValues(values);
            if (sheet.mode === 'add') void add(fields);
            else change(sheet.slot, fields, 'edit');
            setSheet(null);
          }}
          onDelete={
            sheet.mode === 'edit'
              ? () => {
                  removeSlot(sheet.slot);
                  setSheet(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
