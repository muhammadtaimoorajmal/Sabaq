import { type Language, type NotificationType, RTL_LANGUAGES } from '@sabaq/shared';
import type { MailMessage } from './mailer.js';

type Params = Record<string, string | number | null>;

const value = (params: Params, key: string) => String(params[key] ?? '');

/** One line per notification, in the reader's language (the app renders the same types). */
const LINES: Record<NotificationType, Record<Language, (params: Params) => string>> = {
  'announcement.created': {
    en: (p) => `New announcement: ${value(p, 'title')}`,
    ur: (p) => `نیا اعلان: ${value(p, 'title')}`,
  },
  'announcement.updated': {
    en: (p) => `Announcement changed: ${value(p, 'title')}`,
    ur: (p) => `اعلان میں تبدیلی: ${value(p, 'title')}`,
  },
  'task.due_soon': {
    en: (p) => `Due soon: ${value(p, 'title')}`,
    ur: (p) => `جلد جمع کرانا ہے: ${value(p, 'title')}`,
  },
  'task.changed': {
    en: (p) => `Task changed: ${value(p, 'title')}`,
    ur: (p) => `کام میں تبدیلی: ${value(p, 'title')}`,
  },
  'study_group.join_requested': {
    en: (p) => `${value(p, 'name')} asked to join ${value(p, 'group')}`,
    ur: (p) => `${value(p, 'name')} نے ${value(p, 'group')} میں شامل ہونے کی درخواست کی`,
  },
  'study_group.join_approved': {
    en: (p) => `You are now in ${value(p, 'group')}`,
    ur: (p) => `آپ اب ${value(p, 'group')} میں ہیں`,
  },
  'class.role_changed': {
    en: (p) => `Your role in ${value(p, 'className')} changed`,
    ur: (p) => `${value(p, 'className')} میں آپ کا کردار بدل گیا`,
  },
};

const COPY: Record<
  Language,
  {
    subject: (count: number) => string;
    intro: string;
    action: string;
    outro: string;
    greeting: (name: string) => string;
  }
> = {
  en: {
    subject: (count) => `Sabaq: ${count} new ${count === 1 ? 'update' : 'updates'}`,
    greeting: (name) => `Hello ${name},`,
    intro: 'Here is what happened since your last e-mail:',
    action: 'Open your notifications',
    outro: 'You get this e-mail because e-mail updates are on. Turn them off in Settings.',
  },
  ur: {
    subject: (count) => `سبق: ${count} نئی اطلاعات`,
    greeting: (name) => `السلام علیکم ${name}،`,
    intro: 'آپ کی پچھلی ای میل کے بعد یہ ہوا:',
    action: 'اپنی اطلاعات کھولیں',
    outro: 'آپ کو یہ ای میل اس لیے ملی کیونکہ ای میل اطلاعات آن ہیں۔ انہیں ترتیبات میں بند کریں۔',
  },
};

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** One e-mail gathering a person's new notifications, each linking to its source. */
export function renderDigest({
  to,
  name,
  language,
  appUrl,
  items,
}: {
  to: string;
  name: string;
  language: Language;
  appUrl: string;
  items: { type: NotificationType; params: Params; link: string }[];
}): MailMessage {
  const copy = COPY[language];
  const direction = RTL_LANGUAGES.includes(language) ? 'rtl' : 'ltr';
  const lines = items.map((item) => ({
    text: LINES[item.type][language](item.params),
    url: `${appUrl}${item.link}`,
  }));
  const all = `${appUrl}/notifications`;
  const text = [
    copy.greeting(name),
    '',
    copy.intro,
    '',
    ...lines.map((line) => `• ${line.text}\n  ${line.url}`),
    '',
    `${copy.action}: ${all}`,
    '',
    copy.outro,
  ].join('\n');
  const html = `<!doctype html>
<html lang="${language}" dir="${direction}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(copy.subject(items.length))}</title></head>
<body style="margin:0;padding:24px;background:#f6f7f9;font-family:system-ui,-apple-system,'Segoe UI',Roboto,'Noto Nastaliq Urdu',sans-serif;font-size:16px;line-height:1.6;color:#1f2933">
<main style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px">
<p style="margin:0 0 16px">${escapeHtml(copy.greeting(name))}</p>
<p style="margin:0 0 16px">${escapeHtml(copy.intro)}</p>
<ul style="margin:0 0 24px;padding-inline-start:20px">
${lines.map((line) => `<li style="margin:0 0 8px"><a href="${escapeHtml(line.url)}" style="color:#1d4ed8">${escapeHtml(line.text)}</a></li>`).join('\n')}
</ul>
<p style="margin:0 0 24px"><a href="${escapeHtml(all)}" style="display:inline-block;padding:12px 24px;border-radius:8px;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:600">${escapeHtml(copy.action)}</a></p>
<p style="margin:0;font-size:14px;color:#52606d">${escapeHtml(copy.outro)}</p>
</main>
</body>
</html>`;
  return { to, subject: copy.subject(items.length), text, html };
}
