import {
  type AgendaSession,
  conflictsOf,
  daysBetween,
  moveSlot,
  placeOnDay,
  resizeSlot,
  snapMinutes,
  type StudySlot,
} from '@sabaq/shared';
import { AlertTriangle, GripHorizontal } from 'lucide-react';
import { type DragEvent, type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDay } from '../../lib/calendar';
import { cn } from '../../lib/cn';
import { clockTime } from '../agenda/AgendaItems';
import type { DisplaySettings } from '../announcements/meta';

/** Height of one minute on the grid, in pixels (an hour is 60 px). */
export const MINUTE_PX = 1;
export const TASK_DRAG_TYPE = 'application/x-sabaq-task';

export interface SlotChange {
  start: string;
  end: string;
}
export type ChangeKind = 'move' | 'resize';

interface Drag {
  id: string;
  mode: ChangeKind;
  pointerX: number;
  pointerY: number;
  origin: StudySlot;
  originDay: string;
  preview: SlotChange;
  moved: boolean;
}

/** Splits overlapping slots of one day into side-by-side lanes. */
function lanesOf(items: { id: string; top: number; bottom: number }[]) {
  const sorted = [...items].sort((a, b) => a.top - b.top || b.bottom - a.bottom);
  const result = new Map<string, { lane: number; lanes: number }>();
  let cluster: { id: string; lane: number }[] = [];
  let clusterEnd = -1;
  let laneEnds: number[] = [];
  const close = () => {
    for (const item of cluster) result.set(item.id, { lane: item.lane, lanes: laneEnds.length });
    cluster = [];
    laneEnds = [];
  };
  for (const item of sorted) {
    if (item.top >= clusterEnd) close();
    let lane = laneEnds.findIndex((end) => end <= item.top);
    if (lane === -1) lane = laneEnds.push(item.bottom) - 1;
    else laneEnds[lane] = item.bottom;
    cluster.push({ id: item.id, lane });
    clusterEnd = Math.max(clusterEnd, item.bottom);
  }
  close();
  return result;
}

/**
 * The days of the week side by side (one day on phones), with class meetings in the background
 * and study slots on top. Slots move by dragging or with arrow keys, and resize by dragging their
 * bottom edge or with Shift and the arrows. Tasks can be dropped onto a day.
 */
export function WeekGrid({
  days,
  slots,
  sessions,
  startHour,
  today,
  now,
  display,
  describedBy,
  onChange,
  onOpen,
  onRemove,
  onDropTask,
  classLabel,
}: {
  days: string[];
  slots: StudySlot[];
  sessions: AgendaSession[];
  startHour: number;
  today: string;
  now: Date;
  display: DisplaySettings;
  /** The id of the keyboard instructions. */
  describedBy: string;
  onChange: (slot: StudySlot, change: SlotChange, kind: ChangeKind) => void;
  onOpen: (slot: StudySlot) => void;
  onRemove: (slot: StudySlot) => void;
  onDropTask: (taskId: string, day: string, minute: number) => void;
  classLabel: (session: AgendaSession) => string;
}) {
  const { t } = useTranslation();
  const [drag, setDrag] = useState<Drag | null>(null);
  const suppressClick = useRef(false);
  const timeZone = display.timeZone;
  const height = (24 - startHour) * 60 * MINUTE_PX;
  const active = sessions.filter((session) => session.status !== 'cancelled');
  const shown = (slot: StudySlot): StudySlot =>
    drag?.id === slot.id ? { ...slot, ...drag.preview } : slot;
  const time = (range: { start: string; end: string }) =>
    t('planner.time', {
      start: clockTime(range.start, display),
      end: clockTime(range.end, display),
    });

  const dayUnder = (x: number, y: number) =>
    document
      .elementsFromPoint(x, y)
      .map((element) => (element as HTMLElement).dataset.day)
      .find(Boolean);

  const startDrag = (event: PointerEvent, slot: StudySlot, mode: ChangeKind, day: string) => {
    if (event.button !== 0) return;
    // On touch screens the slot itself scrolls the page; only the handles drag.
    const handle = (event.target as HTMLElement).closest('[data-drag-handle]');
    if (event.pointerType === 'touch' && !handle) return;
    if (mode === 'resize') event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({
      id: slot.id,
      mode,
      pointerX: event.clientX,
      pointerY: event.clientY,
      origin: slot,
      originDay: day,
      preview: { start: slot.start, end: slot.end },
      moved: false,
    });
  };

  const moveDrag = (event: PointerEvent) => {
    if (!drag) return;
    const dx = event.clientX - drag.pointerX;
    const dy = event.clientY - drag.pointerY;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    const minutes = snapMinutes(dy / MINUTE_PX);
    const preview =
      drag.mode === 'resize'
        ? resizeSlot(drag.origin, minutes)
        : moveSlot(
            drag.origin,
            {
              days: daysBetween(
                drag.originDay,
                dayUnder(event.clientX, event.clientY) ?? drag.originDay,
              ),
              minutes,
            },
            timeZone,
          );
    setDrag({ ...drag, moved: true, preview });
  };

  const endDrag = () => {
    if (!drag) return;
    const { origin, preview, moved, mode } = drag;
    setDrag(null);
    if (!moved) return;
    suppressClick.current = true;
    if (preview.start !== origin.start || preview.end !== origin.end)
      onChange(origin, preview, mode);
  };

  const onKey = (event: KeyboardEvent, slot: StudySlot) => {
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onRemove(slot);
      return;
    }
    const vertical = { ArrowUp: -15, ArrowDown: 15 }[event.key];
    const rtl = document.documentElement.dir === 'rtl';
    const horizontal = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[event.key];
    if (vertical === undefined && horizontal === undefined) return;
    event.preventDefault();
    if (vertical !== undefined && event.shiftKey) {
      onChange(slot, resizeSlot(slot, vertical), 'resize');
    } else {
      onChange(
        slot,
        moveSlot(
          slot,
          vertical !== undefined ? { minutes: vertical } : { days: horizontal },
          timeZone,
        ),
        'move',
      );
    }
  };

  const dropTask = (event: DragEvent<HTMLDivElement>, day: string) => {
    const taskId = event.dataTransfer.getData(TASK_DRAG_TYPE);
    if (!taskId) return;
    event.preventDefault();
    const offset = (event.clientY || 0) - event.currentTarget.getBoundingClientRect().top;
    onDropTask(taskId, day, startHour * 60 + Math.max(0, snapMinutes(offset / MINUTE_PX)));
  };

  const hours = Array.from({ length: 24 - startHour }, (_, index) => startHour + index);

  return (
    <div className="flex flex-col">
      <div
        className="sticky top-0 z-30 grid gap-px bg-canvas pt-1"
        style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <span aria-hidden="true" />
        {days.map((day) => (
          <span
            key={day}
            className={cn(
              'pb-2 text-center text-sm font-semibold',
              day === today ? 'text-primary-text' : 'text-muted',
            )}
          >
            {formatDay(day, display.language, { weekday: 'short', day: 'numeric' })}
          </span>
        ))}
      </div>
      <div
        className="grid gap-px"
        style={{ gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div aria-hidden="true" className="relative" style={{ height }}>
          {hours.map((hour) => (
            <span
              key={hour}
              className="absolute end-2 -translate-y-1/2 text-xs text-muted tabular-nums"
              style={{ top: (hour - startHour) * 60 * MINUTE_PX }}
            >
              {hour > startHour &&
                clockTime(new Date(Date.UTC(2026, 0, 1, hour)).toISOString(), {
                  ...display,
                  timeZone: 'UTC',
                })}
            </span>
          ))}
        </div>
        {days.map((day) => {
          const placed = slots.map(shown).flatMap((slot) => {
            const place = placeOnDay(slot, day, timeZone);
            return place ? [{ slot, place }] : [];
          });
          const lanes = lanesOf(
            placed.map(({ slot, place }) => ({
              id: slot.id,
              top: place.top,
              bottom: place.bottom,
            })),
          );
          const nowPlace =
            day === today
              ? placeOnDay({ start: now, end: new Date(now.getTime() + 60_000) }, day, timeZone)
              : null;
          return (
            // Dropping a task is a shortcut for mouse users; "Plan" on each task does the same.
            // eslint-disable-next-line jsx-a11y/no-static-element-interactions
            <div
              key={day}
              data-day={day}
              onDragOver={(event) => {
                if (event.dataTransfer.types.includes(TASK_DRAG_TYPE)) event.preventDefault();
              }}
              onDrop={(event) => dropTask(event, day)}
              className={cn(
                'relative overflow-hidden rounded-md border-default border-border',
                day === today ? 'bg-primary-soft/40' : 'bg-surface',
              )}
              style={{
                height,
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent 0, transparent 59px, var(--color-border) 59px, var(--color-border) 60px)',
              }}
            >
              {active.flatMap((session) => {
                const place = placeOnDay(
                  { start: session.startsAt, end: session.endsAt },
                  day,
                  timeZone,
                );
                if (!place) return [];
                return [
                  <div
                    key={session.id}
                    aria-hidden="true"
                    className="absolute inset-x-0 overflow-hidden border-y border-border-strong/40 bg-surface-sunken px-1 text-xs text-muted [background-image:repeating-linear-gradient(135deg,transparent_0,transparent_6px,var(--color-border)_6px,var(--color-border)_7px)]"
                    style={{
                      top: (place.top - startHour * 60) * MINUTE_PX,
                      height: (place.bottom - place.top) * MINUTE_PX,
                    }}
                  >
                    {classLabel(session)}
                  </div>,
                ];
              })}
              {nowPlace && (
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 z-10 h-0.5 bg-danger"
                  style={{ top: (nowPlace.top - startHour * 60) * MINUTE_PX }}
                />
              )}
              {placed.map(({ slot, place }) => {
                const lane = lanes.get(slot.id) ?? { lane: 0, lanes: 1 };
                const clashes = conflictsOf(
                  slot,
                  active.map((session) => ({
                    start: session.startsAt,
                    end: session.endsAt,
                    label: classLabel(session),
                  })),
                );
                const overlapping = conflictsOf(
                  slot,
                  slots.map(shown).filter((other) => other.id !== slot.id),
                );
                const warn = clashes.length > 0 || overlapping.length > 0;
                const top = (place.top - startHour * 60) * MINUTE_PX;
                const blockHeight = Math.max(28, (place.bottom - place.top) * MINUTE_PX);
                return (
                  <div
                    key={slot.id}
                    className="absolute z-20 p-0.5"
                    style={{
                      top,
                      height: blockHeight,
                      insetInlineStart: `${(lane.lane / lane.lanes) * 100}%`,
                      width: `${100 / lane.lanes}%`,
                    }}
                  >
                    <button
                      type="button"
                      data-slot={slot.id}
                      aria-describedby={describedBy}
                      onPointerDown={(event) => startDrag(event, slot, 'move', day)}
                      onPointerMove={moveDrag}
                      onPointerUp={endDrag}
                      onPointerCancel={() => setDrag(null)}
                      onKeyDown={(event) => onKey(event, slot)}
                      onClick={() => {
                        if (suppressClick.current) {
                          suppressClick.current = false;
                          return;
                        }
                        onOpen(slot);
                      }}
                      className={cn(
                        'flex size-full flex-col items-start overflow-hidden rounded-md border-default px-1.5 py-1 text-start text-xs shadow-sm select-none',
                        'cursor-grab active:cursor-grabbing pointer-coarse:cursor-pointer',
                        warn
                          ? 'border-warning bg-warning-soft text-text'
                          : 'border-primary bg-primary-soft text-text',
                        drag?.id === slot.id && 'opacity-80 ring-2 ring-focus',
                      )}
                    >
                      <span className="w-full truncate font-semibold">{slot.title}</span>
                      <span className="tabular-nums text-muted">{time(slot)}</span>
                      {clashes.length > 0 && (
                        <span className="flex items-center gap-1 font-semibold text-warning-text">
                          <AlertTriangle aria-hidden="true" className="size-3 shrink-0" />
                          {t('planner.clashes', {
                            what: clashes.map((item) => item.label).join(', '),
                          })}
                        </span>
                      )}
                      {clashes.length === 0 && overlapping.length > 0 && (
                        <span className="flex items-center gap-1 font-semibold text-warning-text">
                          <AlertTriangle aria-hidden="true" className="size-3 shrink-0" />
                          {t('planner.overlaps', { title: overlapping[0]?.title ?? '' })}
                        </span>
                      )}
                      <span
                        data-drag-handle
                        aria-hidden="true"
                        className="absolute end-1 top-1 hidden touch-none text-muted pointer-coarse:block"
                      >
                        <GripHorizontal className="size-4" />
                      </span>
                    </button>
                    <span
                      data-drag-handle
                      role="presentation"
                      title={t('planner.resize', { title: slot.title })}
                      onPointerDown={(event) => startDrag(event, slot, 'resize', day)}
                      onPointerMove={moveDrag}
                      onPointerUp={endDrag}
                      onPointerCancel={() => setDrag(null)}
                      className="absolute inset-x-2 bottom-0 h-2 cursor-ns-resize touch-none rounded-full hover:bg-primary/40 pointer-coarse:h-4 pointer-coarse:bg-primary/20"
                    />
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
