import type { i18n as I18n } from 'i18next'

/** Return the active language, not the detected locale. */
export const activeLang = (i18n: I18n): string => i18n.resolvedLanguage || i18n.language || 'en'

/** Use Gregorian dates. */
export const dateLocaleFor = (lang: string): string =>
  lang === 'fa' ? 'fa-IR' : lang === 'ar' ? 'ar' : lang === 'es' ? 'es-ES' : lang === 'fr' ? 'fr-FR' : 'en-GB'
