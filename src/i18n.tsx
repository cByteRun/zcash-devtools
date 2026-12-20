import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import messages from './messages.json'
import c from './App.module.css'

const storageKey = 'zecshield.locale'
const subtitle = 'Privacy CI for Zcash Payments'
const options = [
  { locale: 'en', name: 'English', label: 'EN' },
  { locale: 'ru', name: 'Русский', label: 'RU' },
  { locale: 'kk', name: 'Қазақша', label: 'KZ' },
] as const
type Locale = typeof options[number]['locale']
export type Translate = (message: string, values?: Record<string, string | number>) => string

const catalog: Partial<Record<string, Record<Exclude<Locale, 'en'>, string>>> = messages
function messageFor(locale: Locale, message: string) {
  return locale === 'en' ? message : catalog[message]?.[locale] ?? message
}

const initial = {
  locale: 'en' as Locale,
  choose: (_locale: Locale) => {},
  t: ((message) => message) as Translate,
}
const LanguageContext = createContext(initial)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, choose] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      return options.find((option) => option.locale === saved)?.locale ?? 'en'
    } catch {
      return 'en'
    }
  })
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = 'ZecShield Guard · ' + messageFor(locale, subtitle)
    try {
      localStorage.setItem(storageKey, locale)
    } catch {
      // Language selection still works when browser storage is unavailable.
    }
  }, [locale])

  const t: Translate = (message, values) => {
    const localized = messageFor(locale, message)
    return values ? localized.replace(/\{(\w+)\}/g, (token, name: string) => String(values[name] ?? token)) : localized
  }
  return <LanguageContext.Provider value={{ locale, choose, t }}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}

export function useTranslation() {
  return useLanguage().t
}

// Overlay each translation in the same layout box, including inline links.
export function StableTranslation({ children }: { children: (translate: (message: string) => string) => ReactNode }) {
  const { locale } = useLanguage()
  return (
    <span className={c.stableText}>
      {options.map(({ locale: option }) => (
        <span key={option} lang={option} aria-hidden={option !== locale || undefined}>
          {children((message) => messageFor(option, message))}
        </span>
      ))}
    </span>
  )
}

export function StableText({ message }: { message: string }) {
  return <StableTranslation>{(translate) => translate(message)}</StableTranslation>
}

export function LanguagePicker({ className }: { className: string }) {
  const { locale, choose, t } = useLanguage()
  return (
    <div className={className} role="group" aria-label={t('Language')}>
      {options.map(({ locale: option, name, label }) => (
        <button key={option} type="button" lang={option} aria-label={name}
          aria-pressed={locale === option} onClick={() => choose(option)}>
          {label}
        </button>
      ))}
    </div>
  )
}
