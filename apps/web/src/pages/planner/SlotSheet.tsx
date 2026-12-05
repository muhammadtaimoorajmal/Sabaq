import { type AgendaTask, conflictsOf, instantAt } from '@sabaq/shared';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Button,
  ErrorSummary,
  type FormError,
  Field,
  Input,
  Select,
  Sheet,
  SheetContent,
} from '../../components/ui';
import { formatDuration } from './planner-format';

/** Lengths offered for a slot, in minutes. */
const LENGTHS = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360, 480];

export interface SlotValues {
  title: string;
  taskId: string | null;
  day: string;
  /** Minutes after midnight. */
  minute: number;
  length: number;
}

const pad = (value: number) => String(value).padStart(2, '0');
const toTime = (minute: number) => `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
const fromTime = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};
/** The calendar day `days` after a `YYYY-MM-DD` day. */
const shiftDay = (day: string, days: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

/**
 * Adds or changes a study slot with ordinary form fields: the way to plan without dragging,
 * for keyboards, screen readers and touch screens alike.
 */
export function SlotSheet({
  open,
  onOpenChange,
  mode,
  initial,
  tasks,
  timeZone,
  classesOn,
  onSave,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'add' | 'edit';
  initial: SlotValues;
  tasks: AgendaTask[];
  timeZone: string;
  /** Class meetings, with a label, to warn about clashes. */
  classesOn: { start: string; end: string; label: string }[];
  onSave: (values: SlotValues) => void;
  onDelete?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [values, setValues] = useState(initial);
  const [attempt, setAttempt] = useState(0);
  const set = (change: Partial<SlotValues>) => setValues((current) => ({ ...current, ...change }));

  const errors: FormError[] = [];
  if (!values.title.trim())
    errors.push({ field: 'slot-title', message: t('planner.sheet.required') });
  if (!values.day) errors.push({ field: 'slot-day', message: t('planner.sheet.required') });
  const shown = attempt > 0 ? errors : [];
  const errorFor = (field: string) => shown.find((error) => error.field === field)?.message;

  /** One-tap moves for touch screens, where dragging a block also scrolls the page. */
  const moves = [
    {
      key: 'earlier',
      change: { minute: Math.max(0, values.minute - 60) },
      off: values.minute < 60,
    },
    {
      key: 'later',
      change: { minute: Math.min(24 * 60 - values.length, values.minute + 60) },
      off: values.minute + values.length + 60 > 24 * 60,
    },
    { key: 'dayBefore', change: { day: values.day && shiftDay(values.day, -1) }, off: !values.day },
    { key: 'dayAfter', change: { day: values.day && shiftDay(values.day, 1) }, off: !values.day },
  ] as const;

  const start = values.day ? instantAt(values.day, values.minute, timeZone) : null;
  const clashes = start
    ? conflictsOf({ start, end: new Date(start.getTime() + values.length * 60_000) }, classesOn)
    : [];

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempt((current) => current + 1);
    if (errors.length > 0) return;
    onSave({ ...values, title: values.title.trim() });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title={mode === 'add' ? t('planner.sheet.addTitle') : t('planner.sheet.editTitle')}
        description={t('planner.sheet.intro')}
        footer={
          <>
            {onDelete && (
              <Button variant="ghost" className="me-auto" onClick={onDelete}>
                {t('planner.sheet.delete')}
              </Button>
            )}
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" form="slot-form">
              {mode === 'add' ? t('planner.sheet.add') : t('planner.sheet.save')}
            </Button>
          </>
        }
      >
        <form id="slot-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
          <ErrorSummary errors={shown} attempt={attempt} />
          <Field id="slot-task" label={t('planner.sheet.task')} optional>
            <Select
              value={values.taskId ?? ''}
              onChange={(event) => {
                const task = tasks.find((item) => item.id === event.target.value);
                set({
                  taskId: task?.id ?? null,
                  // Choosing a task names the slot after it, unless a name was typed.
                  ...(task && !values.title.trim() && { title: task.title }),
                });
              }}
            >
              <option value="">{t('planner.sheet.noTask')}</option>
              {tasks.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.course ? `${task.course.code} · ` : ''}
                  {task.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            id="slot-title"
            label={t('planner.sheet.title')}
            error={errorFor('slot-title')}
            required
          >
            <Input
              autoComplete="off"
              maxLength={140}
              value={values.title}
              onChange={(event) => set({ title: event.target.value })}
            />
          </Field>
          <div className="flex flex-wrap gap-4">
            <Field
              id="slot-day"
              label={t('planner.sheet.day')}
              error={errorFor('slot-day')}
              required
              className="min-w-40 flex-1"
            >
              <Input
                type="date"
                value={values.day}
                onChange={(event) => set({ day: event.target.value })}
              />
            </Field>
            <Field id="slot-start" label={t('planner.sheet.start')} className="min-w-32 flex-1">
              <Input
                type="time"
                step={900}
                value={toTime(values.minute)}
                onChange={(event) =>
                  event.target.value && set({ minute: fromTime(event.target.value) })
                }
              />
            </Field>
            <Field id="slot-length" label={t('planner.sheet.length')} className="min-w-32 flex-1">
              <Select
                value={String(values.length)}
                onChange={(event) => set({ length: Number(event.target.value) })}
              >
                {[...new Set([...LENGTHS, values.length])]
                  .sort((a, b) => a - b)
                  .map((length) => (
                    <option key={length} value={length}>
                      {formatDuration(length, t)}
                    </option>
                  ))}
              </Select>
            </Field>
          </div>
          {mode === 'edit' && (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">{t('planner.sheet.move')}</legend>
              <div className="grid grid-cols-2 gap-2">
                {moves.map((move) => (
                  <Button
                    key={move.key}
                    variant="secondary"
                    disabled={move.off}
                    onClick={() => set(move.change)}
                  >
                    {t(`planner.sheet.moves.${move.key}`)}
                  </Button>
                ))}
              </div>
            </fieldset>
          )}
          {clashes.length > 0 && (
            <Alert
              tone="warning"
              title={t('planner.sheet.clash', {
                what: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(
                  clashes.map((item) => item.label),
                ),
              })}
            />
          )}
        </form>
      </SheetContent>
    </Sheet>
  );
}
