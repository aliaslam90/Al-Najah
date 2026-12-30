import { useEffect, useMemo, useRef, useState } from 'react'
import { History, ExternalLink, Save, Send, RotateCcw, X, PanelRight, ArrowRight, MousePointerClick } from 'lucide-react'
import { toast } from 'sonner'
import { api, type Doc, type Revision, type User } from './api'
import { FieldEditor, DocKeyContext, SectionContext, FocusContext, type Json } from './FieldEditor'
import { findPick, focusText, forgetDoc, type PickMatch } from './pick'
import { sectionInfo, HIDDEN_FIELDS } from './labels'
import { docInfo, DOCS, GROUP_LABEL } from './registry'
import { ALL_DEFAULTS } from '../content/allDefaults'
import { bilingualize, overlay } from '../content/core'

/** Fields added to the site after this content was saved show up in the editor with their built-in text. */
const withDefaults = (key: string, draft: unknown) => (key in ALL_DEFAULTS && draft && typeof draft === 'object' ? overlay(bilingualize(ALL_DEFAULTS[key]), draft) : draft)

const go = (to: string) => { window.location.hash = to }
/** Open another document and point at a text in it (used by "click on the page" and the help links). */
export function openDoc(key: string, text = '') { if (text) sessionStorage.setItem('cms-focus', text); go('/doc/' + encodeURIComponent(key)) }

export function DocEditor({ docKey, user, onChanged }: { docKey: string; user: User; onChanged: () => void }) {
  const [doc, setDoc] = useState<Doc | null>(null)
  const [data, setData] = useState<Json | null>(null)
  const [saving, setSaving] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [tab, setTab] = useState<string | null>(null)
  const info = docInfo(docKey)
  const [showPage, setShowPage] = useState(() => localStorage.getItem('cms-preview') !== 'off')
  const [focus, setFocus] = useState({ text: '', n: 0 })
  const [elsewhere, setElsewhere] = useState<PickMatch | null>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const editorRef = useRef<HTMLDivElement>(null)
  const dataRef = useRef<Json | null>(null)
  dataRef.current = data
  const togglePage = () => setShowPage((v) => { localStorage.setItem('cms-preview', v ? 'off' : 'on'); return !v })

  // Keep the page preview in step with what is typed, before saving
  const sendDraft = () => frame.current?.contentWindow?.postMessage({ type: 'cms-draft', docKey, data: dataRef.current }, window.location.origin)
  useEffect(() => { if (!showPage || data === null) return; const t = setTimeout(sendDraft, 150); return () => clearTimeout(t) }, [data, showPage])

  // Click on the page preview -> open the section and box that holds that text
  const point = (text: string, section?: string) => {
    if (section) setTab(section)
    setFocus({ text, n: Date.now() })
    setTimeout(() => focusText(text, editorRef.current), 60)
  }
  useEffect(() => {
    const h = async (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return
      if (e.data?.type === 'cms-ready') sendDraft()
      if (e.data?.type !== 'cms-pick') return
      const m = await findPick(docKey, dataRef.current, e.data.texts ?? [], e.data.src ?? '')
      if (!m) { toast('That part can’t be changed here. Try clicking a heading or text.'); return }
      if (m.docKey === docKey) { setElsewhere(null); point(m.text, m.section) }
      else setElsewhere(m)
    }
    window.addEventListener('message', h)
    return () => window.removeEventListener('message', h)
  }, [docKey])

  const load = () => api.doc(docKey).then((r) => { if (r.doc) r.doc.draft = withDefaults(docKey, r.doc.draft); setDoc(r.doc); setData((r.doc?.draft ?? {}) as Json) }).catch((e) => toast.error(e.message))
  useEffect(() => { setDoc(null); setData(null); setTab(null); setElsewhere(null); load() }, [docKey])
  // Arrived from a link that points at a text: open it once the content is here
  useEffect(() => {
    if (data === null) return
    const t = sessionStorage.getItem('cms-focus')
    if (!t) return
    sessionStorage.removeItem('cms-focus')
    const sec = Object.entries(data as Record<string, Json>).find(([, v]) => JSON.stringify(v).includes(JSON.stringify(t).slice(1, -1)))?.[0]
    point(t, sec)
  }, [doc])

  const dirty = useMemo(() => doc && data !== null && JSON.stringify(doc.draft) !== JSON.stringify(data), [doc, data])

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [dirty])

  const save = async () => {
    setSaving(true)
    try { const r = await api.saveDraft(docKey, data, doc?.rev); r.doc.draft = withDefaults(docKey, r.doc.draft); setDoc(r.doc); setData(r.doc.draft as Json); forgetDoc(docKey); toast.success('Draft saved'); onChanged() }
    catch (e: any) { toast.error(e.message) }
    finally { setSaving(false) }
  }
  const publish = async () => {
    setSaving(true)
    try {
      if (dirty) { const r = await api.saveDraft(docKey, data, doc?.rev); setDoc(r.doc); setData(r.doc.draft as Json) }
      await api.publish([docKey])
      toast.success('Published: live on the website now')
      forgetDoc(docKey); await load(); onChanged()
    } catch (e: any) { toast.error(e.message) }
    finally { setSaving(false) }
  }

  if (!doc || data === null) return <p className="text-slate-500">Loading…</p>

  const keys = data && typeof data === 'object' && !Array.isArray(data) ? Object.keys(data).filter((k) => !k.startsWith('_') && !HIDDEN_FIELDS.has(k)) : []
  // Google settings go last; everything else keeps the page's own order
  const sections = [...keys.filter((k) => k !== 'seo'), ...keys.filter((k) => k === 'seo')]
  const readOnly = docKey.startsWith('settings:') && user.role !== 'admin'
  const asSections = sections.length > 1 && !docKey.startsWith('collection:')
  const obj = data as Record<string, Json>
  const current = tab && sections.includes(tab) ? tab : sections[0]

  return (
    <DocKeyContext.Provider value={docKey}>
    <div>
      <div className="sticky top-0 z-20 -mx-8 -mt-6 mb-6 border-b bg-white/95 px-8 pt-4 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1a1a1a]">{info.title}</h1>
          <div className="mt-0.5 text-xs text-slate-500">
            {dirty ? <span className="font-medium text-neutral-900">You have changes that aren’t live yet: press Publish</span>
              : doc.hasUnpublished ? <span className="font-medium text-neutral-900">Draft saved, not live yet</span>
              : <span className="text-neutral-700">Live on the website</span>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {info.path && <button onClick={togglePage} className={`inline-flex items-center gap-1 rounded-md border px-3 py-2 text-sm hover:bg-slate-50 ${showPage ? 'bg-slate-100' : ''}`}><PanelRight size={15} /> {showPage ? 'Hide page' : 'Show page'}</button>}
          {info.path && <a href={info.path} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-md border px-3 py-2 text-sm hover:bg-slate-50"><ExternalLink size={15} /> View page</a>}
          <button onClick={() => setShowHistory(true)} className="inline-flex items-center gap-1 rounded-md border px-3 py-2 text-sm hover:bg-slate-50"><History size={15} /> History</button>
          {dirty && <button onClick={() => setData(doc.draft as Json)} className="inline-flex items-center gap-1 rounded-md border px-3 py-2 text-sm hover:bg-slate-50"><RotateCcw size={15} /> Undo changes</button>}
          <button disabled={!dirty || saving || readOnly} onClick={save} className="inline-flex items-center gap-1 rounded-md border border-[#1a1a1a] px-3 py-2 text-sm font-medium text-[#1a1a1a] hover:bg-[#1a1a1a]/5 disabled:opacity-40"><Save size={15} /> Save draft</button>
          <button disabled={(!dirty && !doc.hasUnpublished) || saving || readOnly} onClick={publish} className="inline-flex items-center gap-1 rounded-md bg-[#1a1a1a] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a1a1a]/90 disabled:opacity-40"><Send size={15} /> Publish</button>
        </div>
        </div>
        {asSections && (
          <nav className="-mx-8 -mb-px flex gap-1 overflow-x-auto border-t border-slate-200 px-8">
            {sections.map((k, i) => (
              <button key={k} onClick={() => { setTab(k); window.scrollTo({ top: 0 }) }}
                className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium ${current === k ? 'border-[#1a1a1a] text-[#1a1a1a]' : 'border-transparent text-slate-500 hover:text-[#1a1a1a]'}`}>
                {i + 1}. {sectionInfo(docKey, k).title}
              </button>
            ))}
          </nav>
        )}
      </div>

      <div className="flex gap-6">
      <div ref={editorRef} className="min-w-0 flex-1">
      {elsewhere && (
        <div className="mb-5 rounded-xl border border-neutral-300 bg-neutral-100 p-4 text-sm text-neutral-900">
          <div className="flex items-start justify-between gap-3">
            <p>You clicked <b>“{elsewhere.text.length > 60 ? elsewhere.text.slice(0, 60) + '…' : elsewhere.text}”</b>. This isn’t stored on this page: it comes from <b>{docInfo(elsewhere.docKey).title}</b> in <b>{GROUP_LABEL[docInfo(elsewhere.docKey).group]}</b>, so changing it there changes it everywhere it appears.</p>
            <button onClick={() => setElsewhere(null)} className="text-neutral-900"><X size={16} /></button>
          </div>
          <button onClick={() => openDoc(elsewhere.docKey, elsewhere.text)} className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#1a1a1a] px-3 py-1.5 text-sm font-medium text-white hover:bg-[#1a1a1a]/90">Edit it in {docInfo(elsewhere.docKey).title} <ArrowRight size={15} /></button>
        </div>
      )}
      {info.help && <p className="mb-5 rounded-md bg-neutral-100 px-4 py-3 text-sm text-neutral-900">{info.help}</p>}
      {readOnly && <p className="mb-5 rounded-md bg-neutral-100 px-4 py-3 text-sm text-neutral-900">Only admins can change settings.</p>}

      {asSections ? (
        <div className="max-w-6xl">
          {(() => {
            const k = current, si = sectionInfo(docKey, k)
            return (
              <section key={k} className="rounded-xl border bg-white shadow-sm">
                <header className="border-b px-6 py-4">
                  <h2 className="text-lg font-semibold text-[#1a1a1a]">{si.title}</h2>
                  {si.help && <p className="text-sm text-slate-500">{si.help}</p>}
                  <RelatedLinks help={si.help} />
                </header>
                <div className="p-6">
                  <FocusContext.Provider value={focus}><SectionContext.Provider value={k}><FieldEditor name={k} value={obj[k]} depth={0} onChange={(v) => setData({ ...obj, [k]: v })} /></SectionContext.Provider></FocusContext.Provider>
                </div>
              </section>
            )
          })()}
        </div>
      ) : (
        <div className="max-w-6xl rounded-xl border bg-white p-6">
          <FocusContext.Provider value={focus}><FieldEditor name="" value={data} depth={0} onChange={setData} /></FocusContext.Provider>
        </div>
      )}
      </div>
      {info.path && showPage && <PagePreview path={info.path} frame={frame} />}
      </div>

      {showHistory && <HistoryPanel docKey={docKey} user={user} onClose={() => setShowHistory(false)} onRestored={() => { setShowHistory(false); load(); onChanged() }} />}
    </div>
    </DocKeyContext.Provider>
  )
}

/** "The doctors themselves are under … → Doctors." becomes a button that opens that list. */
function RelatedLinks({ help }: { help?: string }) {
  if (!help) return null
  const targets = Object.entries(DOCS).filter(([k, d]) => !k.startsWith('page:') && help.includes('→ ' + d.title))
  if (!targets.length) return null
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {targets.map(([k, d]) => (
        <button key={k} onClick={() => openDoc(k)} className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-900 hover:bg-neutral-100">
          Edit {d.title.toLowerCase()} <ArrowRight size={13} />
        </button>
      ))}
    </div>
  )
}

/** The real page, shown at desktop width and scaled to fit. Clicking in it opens the matching text in the editor. */
function PagePreview({ path, frame }: { path: string; frame: React.RefObject<HTMLIFrameElement | null> }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.45)
  const WIDTH = 1280
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(el.clientWidth / WIDTH))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const src = path + (path.includes('?') ? '&' : '?') + 'cmsframe=1&preview=1'
  return (
    <aside className="sticky top-32 hidden h-[calc(100vh-9rem)] w-[44%] shrink-0 flex-col lg:flex">
      <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-500"><MousePointerClick size={14} /> Click anything on the page to edit it. Your changes show here before you publish.</div>
      <div ref={box} className="relative flex-1 overflow-hidden rounded-xl border bg-white shadow-sm">
        <iframe ref={frame} key={src} src={src} title="Page preview" className="absolute left-0 top-0 origin-top-left border-0"
          style={{ width: WIDTH, height: `${100 / scale}%`, transform: `scale(${scale})` }} />
      </div>
    </aside>
  )
}

function HistoryPanel({ docKey, user, onClose, onRestored }: { docKey: string; user: User; onClose: () => void; onRestored: () => void }) {
  const [revs, setRevs] = useState<Revision[] | null>(null)
  useEffect(() => { api.revisions(docKey).then((r) => setRevs(r.revisions)).catch((e) => toast.error(e.message)) }, [docKey])
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex justify-between"><h2 className="font-semibold">Published versions</h2><button onClick={onClose}><X size={18} /></button></div>
        {!revs ? <p className="text-slate-500">Loading…</p> : revs.length === 0 ? <p className="text-slate-500">Nothing published yet.</p> : (
          <ul className="space-y-2">
            {revs.map((r, i) => (
              <li key={r.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <div>
                  <div className="font-medium">{new Date(r.createdAt + 'Z').toLocaleString()} {i === 0 && <span className="ml-1 rounded bg-neutral-100 px-1.5 text-xs text-neutral-700">live</span>}</div>
                  <div className="text-xs text-slate-500">{r.by || 'setup'}{r.note ? ` · ${r.note}` : ''}</div>
                </div>
                {i > 0 && user.role === 'admin' && (
                  <button className="rounded-md border px-2 py-1 text-xs hover:bg-slate-50" onClick={async () => {
                    if (!confirm('Load this version into the draft? You can review it, then publish.')) return
                    try { await api.restore(r.id); toast.success('Version loaded into draft. Review and publish.'); onRestored() } catch (e: any) { toast.error(e.message) }
                  }}>Restore</button>
                )}
              </li>
            ))}
          </ul>
        )}
        {user.role !== 'admin' && <p className="mt-4 text-xs text-slate-500">Only admins can restore older versions.</p>}
      </div>
    </div>
  )
}
