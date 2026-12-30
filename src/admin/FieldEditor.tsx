import { useRef, useState, useEffect, createContext, useContext } from 'react'
import { ChevronDown, ChevronUp, Copy, Plus, Trash2, Image as ImageIcon, Film, Upload, Eye, Bold, Italic, List, Link as LinkIcon, ListOrdered, EyeOff } from 'lucide-react'
import { MediaPicker } from './MediaLibrary'
import { api } from './api'
import { toast } from 'sonner'
import { fieldLabel, humanizeKey, HIDDEN_FIELDS, hasPlaceholder, isFixedList } from './labels'
import { ICON_NAMES } from '../shared/iconNames'
import { ARABIC_ENABLED } from '../shared/features'

/**
 * Builds a form from the shape of the content itself:
 *  - { en, ar }              -> bilingual text (Arabic falls back to English on the site)
 *  - keys ending in "Html"   -> rich text
 *  - image/src/photo keys    -> media picker
 *  - "icon"                  -> icon picker
 *  - color keys              -> colour picker
 *  - arrays                  -> repeatable list (add, duplicate, reorder, hide, delete)
 */

export type Json = string | number | boolean | null | Json[] | { [k: string]: Json }

export function isBilingual(v: unknown): v is { en: string; ar: string } {
  return !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 2 && 'en' in v && 'ar' in v
}


export const humanize = humanizeKey

/** Which document is being edited, so fields get that page's labels. */
export const DocKeyContext = createContext('')
/** Which section of the page is being edited. */
export const SectionContext = createContext('')
/** Text the editor clicked on the page preview: lists open the item that contains it. */
export const FocusContext = createContext<{ text: string; n: number }>({ text: '', n: 0 })

const isImageKey = (k: string) => /(image|Image|img|Img|photo|Photo|logo|Logo|src|poster|Poster|imageSide)$/.test(k)
const isColorKey = (k: string) => /(color|Color|bg)$/.test(k)
const isVideoKey = (k: string) => /(video|Video)$/.test(k)

/** Short single-line fields sit two per row; images, videos, long text and lists take the full width. */
function isShortField(k: string, v: Json): boolean {
  if (k.endsWith('Html') || isImageKey(k) || isVideoKey(k)) return false
  const text = isBilingual(v) ? v.en : typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? '' : null
  return text !== null && text.length <= 90 && !text.includes('\n')
}

/** Empty copy of an item, used when adding a new entry to a list. */
export function blankLike(v: Json): Json {
  if (Array.isArray(v)) return []
  if (v && typeof v === 'object') {
    const o: Record<string, Json> = {}
    for (const [k, val] of Object.entries(v)) o[k] = k === 'id' ? `new-${Date.now().toString(36)}` : blankLike(val)
    return o
  }
  if (typeof v === 'number') return 0
  if (typeof v === 'boolean') return false
  return ''
}

function itemTitle(item: Json, i: number, singular = 'Item'): string {
  if (item && typeof item === 'object' && !Array.isArray(item)) {
    for (const k of ['name', 'title', 'question', 'label', 'heading', 'id']) {
      const v = (item as any)[k]
      if (typeof v === 'string' && v) return v
      if (isBilingual(v) && v.en) return v.en
    }
  }
  if (typeof item === 'string') return item.slice(0, 60) || `${singular} ${i + 1}`
  if (isBilingual(item)) return item.en.slice(0, 60) || `${singular} ${i + 1}`
  return `${singular} ${i + 1}`
}

const inputCls = 'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/15'

function TextInput({ value, onChange, dir, multiline }: { value: string; onChange: (v: string) => void; dir?: 'rtl' | 'ltr'; multiline?: boolean }) {
  const long = multiline || value.length > 90 || value.includes('\n')
  return long ? (
    <textarea dir={dir} className={inputCls + ' min-h-[90px] leading-relaxed'} value={value} onChange={(e) => onChange(e.target.value)} rows={Math.min(10, Math.max(3, Math.ceil(value.length / 90)))} />
  ) : (
    <input dir={dir} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />
  )
}

function Bilingual({ value, onChange }: { value: { en: string; ar: string }; onChange: (v: Json) => void }) {
  const multiline = value.en.length > 90 || value.ar.length > 90
  if (!ARABIC_ENABLED) return <TextInput value={value.en} onChange={(en) => onChange({ ...value, en })} multiline={multiline} />
  return (
    <div className="grid gap-2 md:grid-cols-2">
      <div>
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">English</div>
        <TextInput value={value.en} onChange={(en) => onChange({ ...value, en })} multiline={multiline} />
      </div>
      <div>
        <div className="mb-1 flex justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          <span>العربية Arabic</span>
          {!value.ar && value.en && <span className="font-normal normal-case text-neutral-900">empty: English is shown</span>}
        </div>
        <TextInput dir="rtl" value={value.ar} onChange={(ar) => onChange({ ...value, ar })} multiline={multiline} />
      </div>
    </div>
  )
}

function RichText({ value, onChange, dir }: { value: string; onChange: (v: string) => void; dir?: 'rtl' | 'ltr' }) {
  const ref = useRef<HTMLDivElement>(null)
  // Only push outside changes into the editor, so the caret doesn't jump while typing
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value
  }, [value])
  const cmd = (c: string, arg?: string) => {
    ref.current?.focus()
    document.execCommand(c, false, arg)
    onChange(ref.current?.innerHTML ?? '')
  }
  const btn = 'rounded p-1.5 text-slate-600 hover:bg-slate-100'
  return (
    <div className="rounded-md border border-slate-300 bg-white">
      <div className="flex gap-1 border-b border-slate-200 px-1 py-1">
        <button type="button" className={btn} title="Bold" onClick={() => cmd('bold')}><Bold size={15} /></button>
        <button type="button" className={btn} title="Italic" onClick={() => cmd('italic')}><Italic size={15} /></button>
        <button type="button" className={btn} title="Bullet list" onClick={() => cmd('insertUnorderedList')}><List size={15} /></button>
        <button type="button" className={btn} title="Numbered list" onClick={() => cmd('insertOrderedList')}><ListOrdered size={15} /></button>
        <button type="button" className={btn} title="Link" onClick={() => { const u = prompt('Link address (https://…, mailto:, tel: or /page)'); if (u) cmd('createLink', u) }}><LinkIcon size={15} /></button>
      </div>
      <div
        ref={ref}
        dir={dir}
        contentEditable
        suppressContentEditableWarning
        className="prose prose-sm max-w-none min-h-[120px] px-3 py-2 text-sm focus:outline-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-neutral-900 [&_a]:underline"
        onInput={(e) => onChange((e.target as HTMLDivElement).innerHTML)}
      />
    </div>
  )
}

function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-24 w-36 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
        {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="text-slate-300" />}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpen(true)} className="rounded-md bg-[#1a1a1a] px-3 py-2 text-sm font-medium text-white hover:bg-[#1a1a1a]/90">Change image</button>
      </div>
      {open && <MediaPicker kind="image" onClose={() => setOpen(false)} onPick={(url) => { onChange(url); setOpen(false) }} />}
    </div>
  )
}

/** Dropdown of the case studies (from Lists → Case studies). */
function CasePicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [opts, setOpts] = useState<{ id: string; title: string }[]>([])
  useEffect(() => {
    api.doc('collection:cases').then((r) => {
      const items = ((r.doc?.draft as any)?.items ?? []) as any[]
      setOpts(items.map((i) => ({ id: String(i.id), title: typeof i.title === 'string' ? i.title : i.title?.en ?? i.id })))
    }).catch(() => {})
  }, [])
  return (
    <div>
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {!opts.some((o) => o.id === value) && <option value={value}>{value || 'Choose a case study'}</option>}
        {opts.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
      </select>
      <p className="mt-1 text-xs text-slate-500">Clicking the photo opens /case-study?case={value}</p>
    </div>
  )
}

function VideoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const upload = async (f: File | undefined) => {
    if (!f) return
    if (f.size > 60 * 1024 * 1024) { toast.error('This video is larger than 60 MB. Please compress it first.'); return }
    setBusy(true)
    try { const r = await api.upload(f); onChange(r.media.url); toast.success('Video uploaded. Press Publish to put it live.') }
    catch (e: any) { toast.error(e.message) }
    finally { setBusy(false); if (ref.current) ref.current.value = '' }
  }
  return (
    <div className="space-y-3">
      <div className="w-full max-w-xl overflow-hidden rounded-lg border border-slate-200 bg-black">
        {value ? <video key={value} src={value} className="block aspect-video w-full" muted loop autoPlay playsInline controls />
          : <div className="flex aspect-video max-w-xl items-center justify-center text-slate-400"><Film /></div>}
      </div>
      <input ref={ref} type="file" accept="video/mp4" hidden onChange={(e) => upload(e.target.files?.[0])} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="inline-flex items-center gap-2 rounded-md bg-[#1a1a1a] px-3 py-2 text-sm font-medium text-white hover:bg-[#1a1a1a]/90 disabled:opacity-60">
          <Upload size={15} /> {busy ? 'Uploading… please wait' : 'Upload new video'}
        </button>
        <button type="button" onClick={() => setOpen(true)} className="rounded-md border px-3 py-2 text-sm hover:bg-slate-50">Pick an uploaded video</button>
        <span className="text-xs text-slate-500">MP4, up to 60 MB.</span>
      </div>
      {open && <MediaPicker kind="video" onClose={() => setOpen(false)} onPick={(url) => { onChange(url); setOpen(false) }} />}
    </div>
  )
}

function Labeled({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <div className="mb-1 text-[13px] font-medium text-slate-700">{label}</div>
      {children}
      {hint && <p className="mt-1 text-xs text-neutral-900">{hint}</p>}
    </label>
  )
}

const PLACEHOLDER_HINT = 'Words in {curly brackets} are filled in automatically (for example {firstName} becomes the doctor’s first name). Keep them as they are.'

export function FieldEditor({ name, value, onChange, depth = 0 }: { name: string; value: Json; onChange: (v: Json) => void; depth?: number }) {
  const docKey = useContext(DocKeyContext)
  const section = useContext(SectionContext)
  const label = fieldLabel(docKey, name, section)

  if (isBilingual(value)) {
    if (name.endsWith('Html')) {
      if (!ARABIC_ENABLED) return <Labeled label={label}><RichText value={value.en} onChange={(en) => onChange({ ...value, en })} /></Labeled>
      return (
        <Labeled label={label}>
          <div className="grid gap-2 md:grid-cols-2">
            <RichText value={value.en} onChange={(en) => onChange({ ...value, en })} />
            <RichText dir="rtl" value={value.ar} onChange={(ar) => onChange({ ...value, ar })} />
          </div>
        </Labeled>
      )
    }
    return <Labeled label={label} hint={hasPlaceholder(value.en) ? PLACEHOLDER_HINT : undefined}><Bilingual value={value} onChange={onChange} /></Labeled>
  }

  if (typeof value === 'string') {
    if (name.endsWith('Html')) return <Labeled label={label}><RichText value={value} onChange={onChange} /></Labeled>
    if (isImageKey(name)) return <Labeled label={label}><ImageField value={value} onChange={onChange} /></Labeled>
    if (name === 'icon') {
      return (
        <Labeled label={label}>
          <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
            {!ICON_NAMES.includes(value) && <option value={value}>{value || '(none)'}</option>}
            {ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </Labeled>
      )
    }
    if (isColorKey(name) && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value || '#000000')) {
      return (
        <Labeled label={label}>
          <div className="flex items-center gap-2">
            <input type="color" value={value || '#000000'} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 rounded border" />
            <input className={inputCls + ' max-w-[140px]'} value={value} onChange={(e) => onChange(e.target.value)} />
          </div>
        </Labeled>
      )
    }
    if (name === 'caseId') {
      return <Labeled label={label}><CasePicker value={value} onChange={onChange} /></Labeled>
    }
    if (name === 'id' || name === 'slug') {
      return (
        <Labeled label={name === 'id' && label === 'Id' ? 'Page address (URL name)' : label}>
          <input className={inputCls + ' font-mono text-xs'} value={value} onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} />
          <p className="mt-1 text-xs text-slate-500">Lowercase letters, numbers and dashes. Changing it changes the page address.</p>
        </Labeled>
      )
    }
    if (isVideoKey(name)) return <Labeled label={label}><VideoField value={value} onChange={onChange} /></Labeled>
    return <Labeled label={label} hint={hasPlaceholder(value) ? PLACEHOLDER_HINT : undefined}><TextInput value={value} onChange={onChange} /></Labeled>
  }

  if (typeof value === 'number') {
    return <Labeled label={label}><input type="number" className={inputCls + ' max-w-[160px]'} value={value} onChange={(e) => onChange(Number(e.target.value))} /></Labeled>
  }

  if (typeof value === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} className="size-4" />
        {name === 'hidden' ? 'Hide this from the website' : label}
      </label>
    )
  }

  if (Array.isArray(value)) return <ListEditor name={name} value={value} onChange={onChange} depth={depth} />

  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([k]) => !HIDDEN_FIELDS.has(k) && k !== 'hidden')
    const body = (
      <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
        {entries.map(([k, v]) => (
          <div key={k} className={isShortField(k, v) ? '' : 'md:col-span-2'}>
            <FieldEditor name={k} value={v} depth={depth + 1} onChange={(nv) => onChange({ ...value, [k]: nv })} />
          </div>
        ))}
      </div>
    )
    if (depth === 0) return body
    return (
      <fieldset className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
        <legend className="px-1 text-sm font-semibold text-[#1a1a1a]">{label}</legend>
        {(value as any)._note && <p className="mb-3 text-xs text-slate-500">{(value as any)._note}</p>}
        {body}
      </fieldset>
    )
  }

  return null
}

function ListEditor(props: { name: string; value: Json[]; onChange: (v: Json) => void; depth: number }) {
  const section = useContext(SectionContext)
  return <SectionContext.Provider value={props.name ? (section ? `${section}.${props.name}` : props.name) : section}><ListEditorInner {...props} parentSection={section} /></SectionContext.Provider>
}

function ListEditorInner({ name, value, onChange, depth, parentSection }: { name: string; value: Json[]; onChange: (v: Json) => void; depth: number; parentSection: string }) {
  const [open, setOpen] = useState<number | null>(null)
  const focus = useContext(FocusContext)
  useEffect(() => {
    if (!focus.text) return
    const needle = JSON.stringify(focus.text).slice(1, -1)
    const i = value.findIndex((v) => JSON.stringify(v).includes(needle))
    if (i >= 0) setOpen(i)
  }, [focus])
  const simple = value.every((v) => typeof v === 'string' || isBilingual(v))
  const move = (i: number, d: number) => {
    const j = i + d
    if (j < 0 || j >= value.length) return
    const next = [...value]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
    if (open === i) setOpen(j)
  }
  const template: Json = value.length ? blankLike(value[0]) : ''
  const docKey = useContext(DocKeyContext)
  const listLabel = fieldLabel(docKey, name, parentSection)
  const singular = (listLabel.replace(/ies$/, 'y').replace(/s$/, '') || 'Item').replace(/^./, (c) => c.toUpperCase())
  const fixed = isFixedList(docKey, name)
  const iconBtn = 'rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30'

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold text-slate-800">{listLabel} <span className="font-normal text-slate-400">({value.length})</span></div>
        {fixed && value.length > 1 && <span className="text-xs text-slate-400">Fixed by the page design: change each one, use the arrows to reorder</span>}
      </div>
      <div className="space-y-2">
        {value.map((item, i) => {
          const hidden = !!(item && typeof item === 'object' && !Array.isArray(item) && (item as any).hidden)
          return (
            <div key={i} className={`rounded-lg border bg-white ${hidden ? 'border-dashed border-slate-300 opacity-70' : 'border-slate-200'}`}>
              <div className="flex items-center gap-1 px-2 py-1.5">
                {simple ? (
                  <div className="min-w-0 flex-1 py-1">
                    <FieldEditor name="" value={item} depth={depth + 1} onChange={(nv) => onChange(value.map((x, k) => (k === i ? nv : x)))} />
                  </div>
                ) : (
                  <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex min-w-0 flex-1 items-center gap-2 px-1 py-1 text-left text-sm font-medium text-slate-800">
                    <ChevronDown size={16} className={`shrink-0 transition ${open === i ? 'rotate-180' : ''}`} />
                    {typeof (item as any)?.image === 'string' && (item as any).image && <img src={(item as any).image} alt="" className="h-9 w-12 shrink-0 rounded object-cover" />}
                    <span className="truncate">{itemTitle(item, i, singular)}</span>
                    {hidden && <span className="flex items-center gap-1 text-xs font-normal text-slate-500"><EyeOff size={12} /> hidden</span>}
                  </button>
                )}
                {!fixed && !simple && item && typeof item === 'object' && !Array.isArray(item) && (
                  <button type="button" title={hidden ? 'Show on website' : 'Hide from website'} className={iconBtn}
                    onClick={() => onChange(value.map((x, k) => (k === i ? { ...(x as object), hidden: !hidden } : x)))}>
                    {hidden ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                )}
                <button type="button" title="Move up" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp size={16} /></button>
                <button type="button" title="Move down" className={iconBtn} disabled={i === value.length - 1} onClick={() => move(i, 1)}><ChevronDown size={16} /></button>
                {!fixed && <button type="button" title="Duplicate" className={iconBtn} onClick={() => { const c = JSON.parse(JSON.stringify(item)); if (c && typeof c === 'object' && 'id' in c) c.id = `${c.id}-copy`; onChange([...value.slice(0, i + 1), c, ...value.slice(i + 1)]) }}><Copy size={15} /></button>}
                {!fixed && <button type="button" title="Delete" className={iconBtn + ' hover:!bg-red-50 hover:!text-red-600'} onClick={() => { if (confirm(`Delete "${itemTitle(item, i, singular)}"?`)) onChange(value.filter((_, k) => k !== i)) }}><Trash2 size={15} /></button>}
              </div>
              {!simple && open === i && (
                <div className="border-t border-slate-100 p-4">
                  <FieldEditor name="" value={item} depth={0} onChange={(nv) => onChange(value.map((x, k) => (k === i ? nv : x)))} />
                </div>
              )}
            </div>
          )
        })}
      </div>
      {!fixed && <button type="button" onClick={() => { onChange([...value, template]); setOpen(value.length) }} className="mt-2 inline-flex items-center gap-1 rounded-md border border-dashed border-slate-400 px-3 py-1.5 text-sm text-slate-700 hover:border-[#1a1a1a] hover:text-[#1a1a1a]">
        <Plus size={15} /> Add {singular.toLowerCase()}
      </button>}
    </div>
  )
}
