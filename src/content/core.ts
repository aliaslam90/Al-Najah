// Shared content helpers for the site, the admin and the seed export.

export type Locale = 'en' | 'ar'
export type Bi = { en: string; ar: string }

export interface SiteContent {
  version?: number
  preview?: boolean
  pages: Record<string, any>
  collections: Record<string, any>
  global: Record<string, any>
  settings: Record<string, any>
}

export const EMPTY_SITE: SiteContent = { pages: {}, collections: {}, global: {}, settings: {} }

export function isBi(v: unknown): v is Bi {
  return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v as object).length === 2 && 'en' in (v as object) && 'ar' in (v as object)
}

/** Bilingual value with English text and optional Arabic. */
export const bi = (en: string, ar = ''): Bi => ({ en, ar })

/** Turn every { en, ar } into a string for the current language (Arabic falls back to English). */
export function localize<T = any>(v: any, locale: Locale): T {
  if (isBi(v)) return (locale === 'ar' && v.ar ? v.ar : v.en) as T
  if (Array.isArray(v)) return v.map((x) => localize(x, locale)) as T
  if (v && typeof v === 'object') {
    const o: Record<string, any> = {}
    for (const [k, x] of Object.entries(v)) o[k] = localize(x, locale)
    return o as T
  }
  return v as T
}

/**
 * CMS content laid over the built-in defaults. Objects merge key by key (so fields added in code later still
 * appear); arrays and plain values from the CMS replace the default.
 */
export function overlay<T>(defaults: T, cms: unknown): T {
  if (cms === undefined || cms === null) return defaults
  if (isBi(defaults)) {
    if (isBi(cms)) return cms as T
    if (typeof cms === 'string') return { en: cms, ar: '' } as T
    return defaults
  }
  if (typeof defaults === 'string') return (isBi(cms) || typeof cms === 'string' ? cms : defaults) as T
  if (Array.isArray(defaults)) return (Array.isArray(cms) ? cms : defaults) as T
  if (defaults && typeof defaults === 'object') {
    if (!cms || typeof cms !== 'object' || Array.isArray(cms)) return defaults
    const out: Record<string, any> = { ...(defaults as any) }
    for (const [k, v] of Object.entries(cms as object)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
      out[k] = Object.prototype.hasOwnProperty.call(out, k) ? overlay((defaults as any)[k], v) : v
    }
    return out as T
  }
  return (typeof cms === typeof defaults ? cms : defaults) as T
}

/** Seed export: turn plain strings into { en, ar } so every text field gets an Arabic box in the admin. */
const NOT_TEXT = /^(_note|id|slug|icon|bgColor|color|href|url|link|video|hidden|category|name|showCaseForm|.*Id|.*(Image|image|Img|img|Side|src|Src|Photo|photo|Logo|logo|Url|Href|Link|Color|Video))$/
export function bilingualize(v: any, key = ''): any {
  if (isBi(v)) return v
  if (typeof v === 'string') return NOT_TEXT.test(key) || v === '' || /^(\/|https?:|#|mailto:|tel:)/.test(v) && !v.includes(' ') ? v : bi(v)
  if (Array.isArray(v)) return v.map((x) => bilingualize(x, key.replace(/s$/, '')))
  if (v && typeof v === 'object') {
    const o: Record<string, any> = {}
    for (const [k, x] of Object.entries(v)) o[k] = bilingualize(x, k)
    return o
  }
  return v
}

/** Items with hidden: true are kept in the CMS but not shown on the site. */
export const visible = <T,>(items: T[]): T[] => items.filter((i: any) => !i?.hidden)

/** Remove every list item marked hidden, at any depth ("Hide from website" in the CMS). */
export function stripHidden<T>(v: T): T {
  if (Array.isArray(v)) return v.filter((x: any) => !(x && typeof x === 'object' && x.hidden === true)).map(stripHidden) as T
  if (v && typeof v === 'object') {
    const o: Record<string, any> = {}
    for (const [k, x] of Object.entries(v)) o[k] = stripHidden(x)
    return o as T
  }
  return v
}
