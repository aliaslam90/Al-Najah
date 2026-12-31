// "Click on the page to edit": find which document and field holds what the editor clicked in the preview.
import { api } from './api'

export interface PickMatch { docKey: string; section: string; text: string }

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').replace(/[.,:;!?…“”"'’‘()\-–—]+/g, ' ').trim()
const fileOf = (u: string) => decodeURIComponent(u.split('?')[0].split('/').pop() || '')

/** Every string in a document with the top-level key it lives under. Bilingual values count by their English text. */
function strings(v: unknown, section = '', out: { section: string; text: string }[] = []) {
  if (typeof v === 'string') out.push({ section, text: v })
  else if (Array.isArray(v)) v.forEach((x) => strings(x, section, out))
  else if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    if ('en' in o && 'ar' in o && Object.keys(o).length === 2) { if (typeof o.en === 'string') out.push({ section, text: o.en }) }
    else for (const [k, x] of Object.entries(o)) if (!k.startsWith('_')) strings(x, section || k, out)
  }
  return out
}

/** Shared documents that can show up on any page: searched after the page itself. */
const SHARED = ['collection:cases', 'global:header', 'global:footer', 'global:case-form', 'settings:site']
const cache = new Map<string, unknown>()
export const forgetDoc = (key: string) => cache.delete(key)

async function load(key: string): Promise<unknown> {
  if (!cache.has(key)) cache.set(key, (await api.doc(key).catch(() => null))?.doc?.draft ?? null)
  return cache.get(key)
}

export async function findPick(currentKey: string, currentData: unknown, texts: string[], src: string): Promise<PickMatch | null> {
  const keys = [currentKey, ...SHARED.filter((k) => k !== currentKey)]
  const docs: [string, unknown][] = [[currentKey, currentData]]
  for (const k of keys.slice(1)) docs.push([k, await load(k)])
  const all = docs.map(([docKey, d]) => ({ docKey, list: strings(d) }))

  // An image or video: match by file name
  if (src) {
    const f = fileOf(src)
    for (const { docKey, list } of all) { const m = list.find((s) => f && fileOf(s.text) === f); if (m) return { docKey, ...m } }
  }
  // Text: nearest clicked text first; an exact match beats a partial one
  for (const raw of texts) {
    const t = norm(raw)
    if (t.length < 2) continue
    for (const { docKey, list } of all) { const m = list.find((s) => norm(s.text) === t); if (m) return { docKey, ...m } }
    if (t.length >= 6) for (const { docKey, list } of all) {
      const m = list.find((s) => { const n = norm(s.text); return n.length >= 6 && (n.includes(t) || t.includes(n)) })
      if (m) return { docKey, ...m }
    }
  }
  return null
}

/** After switching to the right section: scroll to the box holding the text, open it and flash it. */
export function focusText(text: string, root: HTMLElement | null, tries = 8) {
  if (!root || !text) return
  const want = norm(text)
  const fields = Array.from(root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[type=text], input:not([type]), textarea'))
  const el = fields.find((f) => norm(f.value) === want) || fields.find((f) => want.length >= 6 && norm(f.value).includes(want))
  if (!el) { if (tries > 0) setTimeout(() => focusText(text, root, tries - 1), 120); return }
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.focus({ preventScroll: true })
  el.classList.add('ring-4', 'ring-neutral-400')
  setTimeout(() => el.classList.remove('ring-4', 'ring-neutral-400'), 2200)
}
