import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { coverage, directionOf, isIncluded, MIN_COVERAGE, nativeName } from './coverage'

interface LanguageMeta {
  code: string
  label: string
  dir: 'ltr' | 'rtl'
}

// Load translations at build time. English is the source; languages need 70% coverage.
const localeModules = import.meta.glob('/locales/*.json', { eager: true }) as Record<
  string,
  { default: Record<string, unknown> }
>

const resources: Record<string, { translation: Record<string, unknown> }> = {}
export const languages: LanguageMeta[] = []

const source = Object.entries(localeModules).find(([p]) => p.endsWith('/en.json'))?.[1].default

for (const [path, mod] of Object.entries(localeModules)) {
  const code = path.split('/').pop()?.replace('.json', '')
  if (!code) continue
  const cov = source ? coverage(source, mod.default) : 1
  if (!isIncluded(code, cov)) {
    if (import.meta.env.DEV) console.info(`[i18n] "${code}" not offered: ${Math.round(cov * 100)}% < ${MIN_COVERAGE * 100}% translated`)
    continue
  }
  resources[code] = { translation: mod.default }
  languages.push({ code, label: nativeName(code), dir: directionOf(code) })
}
languages.sort((a, b) => (a.code === 'en' ? -1 : b.code === 'en' ? 1 : a.label.localeCompare(b.label)))

export function setLanguage(lang: string) {
  const meta = languages.find(l => l.code === lang)
  if (!meta) return
  i18n.changeLanguage(lang)
  localStorage.setItem('gp_lang', lang)
  document.documentElement.lang = lang
  document.documentElement.dir = meta.dir
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: languages.map(l => l.code),
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage'],
      lookupLocalStorage: 'gp_lang',
    },
  })

const storedLang = localStorage.getItem('gp_lang')
const initialMeta = languages.find(l => l.code === storedLang) ?? languages.find(l => l.code === 'en')
if (initialMeta) {
  document.documentElement.lang = initialMeta.code
  document.documentElement.dir = initialMeta.dir
}

