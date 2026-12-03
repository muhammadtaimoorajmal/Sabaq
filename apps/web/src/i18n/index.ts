import { API_ERROR_CODES, type ApiErrorCode, type Language } from '@sabaq/shared';
import i18next, { type BackendModule, type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { en, type Messages } from './locales/en';

export const resources = { en: { translation: en } } as const;

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation';
    resources: (typeof resources)['en'];
  }
}

/** The Urdu messages, downloaded only by people who use Urdu. */
export const loadUrdu = (): Promise<Messages> => import('./locales/ur').then(({ ur }) => ur);

/** Loads languages other than English (which is bundled, as the fallback) when first needed. */
const lazyLanguages: BackendModule = {
  type: 'backend',
  init: () => undefined,
  read: (language, _namespace, callback) => {
    if (language !== 'ur') {
      callback(null, {});
      return;
    }
    loadUrdu().then(
      (messages) => callback(null, messages),
      (error: unknown) => callback(error as Error, false),
    );
  },
};

/**
 * Creates an i18next instance; each test can have its own. Pass the Urdu messages when the first
 * screen is in Urdu, so it never shows English while they load.
 */
export function createI18n(language: Language = 'en', urdu?: Messages): i18n {
  const instance = i18next.createInstance();
  void instance
    .use(lazyLanguages)
    .use(initReactI18next)
    .init({
      resources: { ...resources, ...(urdu && { ur: { translation: urdu } }) },
      partialBundledLanguages: true,
      lng: language,
      fallbackLng: 'en',
      interpolation: { escapeValue: false },
      returnNull: false,
      initAsync: false,
    });
  return instance;
}

/** The translation key for an API error code, falling back to a generic message. */
export function errorKey(
  code: string | undefined,
): `errors.${ApiErrorCode | 'network' | 'unknown'}` {
  if (code === 'network') return 'errors.network';
  return (API_ERROR_CODES as readonly string[]).includes(code ?? '')
    ? `errors.${code as ApiErrorCode}`
    : 'errors.unknown';
}
