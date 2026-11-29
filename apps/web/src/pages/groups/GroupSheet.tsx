import {
  type ClassForMember,
  type CourseSession,
  type StudyGroupDetail,
  suggestMeetingTimes,
  webUrlSchema,
} from '@sabaq/shared';
import { Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { useCourses } from '../../api/classes';
import { ApiRequestError } from '../../api/client';
import { useGroupMutations } from '../../api/groups';
import {
  Alert,
  Button,
  ErrorSummary,
  type FormError,
  Field,
  IconButton,
  Input,
  SegmentedControl,
  Select,
  Sheet,
  SheetContent,
  Switch,
  Textarea,
} from '../../components/ui';
import { errorKey } from '../../i18n';
import { useMeetingText, weekdayName } from './group-parts';

const DAYS = [1, 2, 3, 4, 5, 6, 0];

interface Draft {
  classId: string;
  courseId: string;
  name: string;
  topic: string;
  capacity: string;
  placeKind: 'in_person' | 'online';
  location: string;
  url: string;
  meetings: Pick<CourseSession, 'dayOfWeek' | 'start' | 'end'>[];
  openToJoin: boolean;
}

/**
 * Starts a study group, or changes one. Suggested meeting times are the weekly times when the
 * class has no lectures or labs.
 */
export function GroupSheet({
  open,
  onOpenChange,
  classes,
  group,
  initialClassId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  classes: ClassForMember[];
  /** The group being edited, or nothing to start a new one. */
  group?: StudyGroupDetail;
  initialClassId?: string;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const meetingText = useMeetingText();
  const { create, update } = useGroupMutations();
  const mutation = group ? update : create;
  const [draft, setDraft] = useState<Draft>(() => ({
    classId: group?.classId ?? initialClassId ?? classes[0]?.id ?? '',
    courseId: group?.courseId ?? '',
    name: group?.name ?? '',
    topic: group?.topic ?? '',
    capacity: String(group?.capacity ?? 6),
    placeKind: group?.place.kind ?? 'in_person',
    location: group?.place.kind === 'in_person' ? group.place.location : '',
    url: group?.place.kind === 'online' ? group.place.url : '',
    meetings: group?.meetings.map(({ dayOfWeek, start, end }) => ({ dayOfWeek, start, end })) ?? [],
    openToJoin: group?.openToJoin ?? true,
  }));
  const [attempt, setAttempt] = useState(0);
  const courses = useCourses(draft.classId);
  const set = (change: Partial<Draft>) => setDraft((current) => ({ ...current, ...change }));
  const setMeeting = (index: number, change: Partial<Draft['meetings'][number]>) =>
    set({
      meetings: draft.meetings.map((meeting, at) =>
        at === index ? { ...meeting, ...change } : meeting,
      ),
    });

  const busy = (courses.data ?? []).flatMap((course) => course.schedule);
  const suggestions = suggestMeetingTimes(busy, { durationMinutes: 60 }).filter(
    (suggestion) =>
      !draft.meetings.some(
        (meeting) =>
          meeting.dayOfWeek === suggestion.dayOfWeek && meeting.start === suggestion.start,
      ),
  );

  const required = t('groups.form.required');
  const errors: FormError[] = [];
  if (!group && !draft.courseId) errors.push({ field: 'group-course', message: required });
  if (!draft.name.trim()) errors.push({ field: 'group-name', message: required });
  const capacity = Number(draft.capacity);
  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 50) {
    errors.push({ field: 'group-capacity', message: t('groups.form.capacityTooSmall') });
  }
  if (draft.placeKind === 'in_person' && !draft.location.trim()) {
    errors.push({ field: 'group-location', message: required });
  }
  if (draft.placeKind === 'online' && !webUrlSchema.safeParse(draft.url.trim()).success) {
    errors.push({ field: 'group-url', message: t('groups.form.invalidUrl') });
  }
  draft.meetings.forEach((meeting, index) => {
    if (!(meeting.start < meeting.end)) {
      errors.push({ field: `group-meeting-${index}-end`, message: t('groups.form.endAfterStart') });
    }
  });
  const shown = attempt > 0 ? errors : [];
  const errorFor = (field: string) => shown.find((error) => error.field === field)?.message;
  const failure = mutation.error instanceof ApiRequestError ? mutation.error : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAttempt((current) => current + 1);
    if (errors.length > 0) return;
    const fields = {
      name: draft.name.trim(),
      topic: draft.topic.trim(),
      capacity,
      place:
        draft.placeKind === 'in_person'
          ? { kind: 'in_person' as const, location: draft.location.trim() }
          : { kind: 'online' as const, url: draft.url.trim() },
      meetings: draft.meetings.map((meeting) => ({
        ...meeting,
        kind: 'other' as const,
        venue: null,
      })),
      openToJoin: draft.openToJoin,
    };
    if (group) {
      update.mutate(
        { id: group.id, input: fields },
        {
          onSuccess: () => {
            toast.success(t('groups.form.saved'));
            onOpenChange(false);
          },
        },
      );
      return;
    }
    create.mutate(
      { classId: draft.classId, input: { ...fields, courseId: draft.courseId } },
      {
        onSuccess: (created) => {
          toast.success(t('groups.form.created'));
          onOpenChange(false);
          void navigate(`/groups/${created.id}`);
        },
      },
    );
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        title={group ? t('groups.form.editTitle') : t('groups.form.createTitle')}
        description={t('groups.form.intro')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form="group-form"
              loading={mutation.isPending}
              loadingText={t('groups.form.saving')}
            >
              {group ? t('groups.form.save') : t('groups.form.create')}
            </Button>
          </>
        }
      >
        <form id="group-form" noValidate onSubmit={submit} className="flex flex-col gap-5">
          <ErrorSummary errors={shown} attempt={attempt} />
          {failure && failure.code !== 'validation_failed' && (
            <Alert
              tone="danger"
              live="assertive"
              title={
                failure.code === 'network' ? t('agenda.offlineChange') : t(errorKey(failure.code))
              }
            />
          )}
          {!group && classes.length > 1 && (
            <Field id="group-class" label={t('groups.class')}>
              <Select
                value={draft.classId}
                onChange={(event) => set({ classId: event.target.value, courseId: '' })}
              >
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {!group && (
            <Field
              id="group-course"
              label={t('groups.course')}
              error={errorFor('group-course')}
              required
            >
              <Select
                value={draft.courseId}
                onChange={(event) => set({ courseId: event.target.value })}
              >
                <option value="" disabled>
                  {t('groups.course')}
                </option>
                {(courses.data ?? []).map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.code} · {course.title}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field
            id="group-name"
            label={t('groups.form.name')}
            hint={t('groups.form.nameHint')}
            error={errorFor('group-name')}
            required
          >
            <Input
              autoComplete="off"
              maxLength={80}
              value={draft.name}
              onChange={(event) => set({ name: event.target.value })}
            />
          </Field>
          <Field id="group-topic" label={t('groups.form.topic')} optional>
            <Textarea
              rows={3}
              maxLength={500}
              value={draft.topic}
              onChange={(event) => set({ topic: event.target.value })}
            />
          </Field>
          <Field
            id="group-capacity"
            label={t('groups.form.capacity')}
            error={errorFor('group-capacity')}
            className="max-w-60"
          >
            <Input
              type="number"
              min={2}
              max={50}
              inputMode="numeric"
              value={draft.capacity}
              onChange={(event) => set({ capacity: event.target.value })}
            />
          </Field>
          <SegmentedControl
            legend={t('groups.form.place')}
            value={draft.placeKind}
            onValueChange={(placeKind) => set({ placeKind })}
            options={[
              { value: 'in_person', label: t('groups.form.inPerson') },
              { value: 'online', label: t('groups.form.onlineKind') },
            ]}
          />
          {draft.placeKind === 'in_person' ? (
            <Field
              id="group-location"
              label={t('groups.form.location')}
              hint={t('groups.form.locationHint')}
              error={errorFor('group-location')}
              required
            >
              <Input
                autoComplete="off"
                maxLength={120}
                value={draft.location}
                onChange={(event) => set({ location: event.target.value })}
              />
            </Field>
          ) : (
            <Field
              id="group-url"
              label={t('groups.form.url')}
              error={errorFor('group-url')}
              required
            >
              <Input
                type="url"
                dir="ltr"
                inputMode="url"
                value={draft.url}
                onChange={(event) => set({ url: event.target.value })}
              />
            </Field>
          )}

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1 font-semibold text-text">{t('groups.form.meetings')}</legend>
            {draft.meetings.map((meeting, index) => (
              <div
                key={index}
                role="group"
                aria-label={t('groups.form.meetingLabel', { number: index + 1 })}
                className="flex flex-wrap items-end gap-3 rounded-lg border-default border-border p-3"
              >
                <Field
                  id={`group-meeting-${index}-day`}
                  label={t('groups.form.day')}
                  className="min-w-36 flex-1"
                >
                  <Select
                    value={String(meeting.dayOfWeek)}
                    onChange={(event) =>
                      setMeeting(index, { dayOfWeek: Number(event.target.value) })
                    }
                  >
                    {DAYS.map((day) => (
                      <option key={day} value={day}>
                        {weekdayName(day, i18n.language)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  id={`group-meeting-${index}-start`}
                  label={t('groups.form.start')}
                  className="min-w-28 flex-1"
                >
                  <Input
                    type="time"
                    step={900}
                    value={meeting.start}
                    onChange={(event) =>
                      event.target.value && setMeeting(index, { start: event.target.value })
                    }
                  />
                </Field>
                <Field
                  id={`group-meeting-${index}-end`}
                  label={t('groups.form.end')}
                  error={errorFor(`group-meeting-${index}-end`)}
                  className="min-w-28 flex-1"
                >
                  <Input
                    type="time"
                    step={900}
                    value={meeting.end}
                    onChange={(event) =>
                      event.target.value && setMeeting(index, { end: event.target.value })
                    }
                  />
                </Field>
                <IconButton
                  label={t('groups.form.removeMeeting', { number: index + 1 })}
                  icon={<Trash2 />}
                  onClick={() => set({ meetings: draft.meetings.filter((_, at) => at !== index) })}
                />
              </div>
            ))}
            {suggestions.length > 0 && draft.meetings.length < 7 && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-semibold text-text">{t('groups.form.suggested')}</p>
                <p className="text-sm text-muted">{t('groups.form.suggestedHint')}</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((suggestion) => (
                    <Button
                      key={`${suggestion.dayOfWeek}-${suggestion.start}`}
                      variant="secondary"
                      size="sm"
                      aria-label={t('groups.form.useSuggestion', { when: meetingText(suggestion) })}
                      onClick={() => set({ meetings: [...draft.meetings, suggestion] })}
                    >
                      <Plus aria-hidden="true" />
                      {meetingText(suggestion)}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {draft.meetings.length < 7 && (
              <Button
                variant="ghost"
                size="sm"
                className="self-start"
                onClick={() =>
                  set({
                    meetings: [...draft.meetings, { dayOfWeek: 1, start: '16:00', end: '17:00' }],
                  })
                }
              >
                <Plus aria-hidden="true" />
                {t('groups.form.addMeeting')}
              </Button>
            )}
          </fieldset>

          <Switch
            checked={draft.openToJoin}
            onCheckedChange={(openToJoin) => set({ openToJoin })}
            label={t('groups.form.openToJoin')}
            description={t('groups.form.openHint')}
          />
        </form>
      </SheetContent>
    </Sheet>
  );
}
