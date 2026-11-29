import type { Notification } from '@sabaq/shared';
import { useTranslation } from 'react-i18next';

/** A notification in words, in the reader's language, with a second line for context. */
export function useNotificationText() {
  const { t } = useTranslation();
  return (item: Notification): { text: string; detail: string | null } => {
    const value = (key: string) => String(item.params[key] ?? '');
    const key = item.type.replace(/\./g, '_') as
      | 'announcement_created'
      | 'announcement_updated'
      | 'task_due_soon'
      | 'task_changed'
      | 'study_group_join_requested'
      | 'study_group_join_approved'
      | 'class_role_changed';
    const role = value('role');
    const text = t(`notifications.messages.${key}`, {
      title: value('title'),
      name: value('name'),
      group: value('group'),
      className: value('className'),
      role: role ? t(`classes.roles.${role as 'student'}`) : '',
    });
    const detail = [value('course'), item.type.startsWith('announcement') ? value('className') : '']
      .filter(Boolean)
      .join(' · ');
    return { text, detail: detail || null };
  };
}
