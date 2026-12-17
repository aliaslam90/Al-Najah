import { useEffect, useMemo, useState } from 'react'
import { CalendarCheck, MessageSquare, Check, RotateCcw, Trash2, Download, Mail, Phone, X, FileText, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { api, type InboxItem, type InboxKind, type InboxCounts } from './api'

const KINDS: { kind: InboxKind; label: string; icon: typeof Mail; empty: string }[] = [
  { kind: 'case', label: 'Case requests', icon: CalendarCheck, empty: 'No case requests yet.' },
  { kind: 'newsletter', label: 'Newsletter signups', icon: MessageSquare, empty: 'No newsletter signups yet.' },
]

const when = (s: string) => new Date(s.replace(' ', 'T') + 'Z').toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/** Every case request and newsletter signup sent from the website. Also emailed to the lab as before. */
export function InboxPage({ onCounts }: { onCounts: (c: InboxCounts) => void }) {
  const [kind, setKind] = useState<InboxKind>('case')
  const [items, setItems] = useState<InboxItem[] | null>(null)
  const [counts, setCounts] = useState<InboxCounts>({ case: 0, newsletter: 0 })
  const [open, setOpen] = useState<InboxItem | null>(null)
  const [showDone, setShowDone] = useState(false)

  const load = () => api.inbox(kind).then((r) => { setItems(r.items); setCounts(r.counts); onCounts(r.counts) }).catch((e) => toast.error(e.message))
  useEffect(() => { setItems(null); load() }, [kind])

  const list = useMemo(() => (items ?? []).filter((i) => showDone || i.status === 'new'), [items, showDone])
  const doneCount = (items ?? []).filter((i) => i.status === 'done').length

  const setStatus = async (it: InboxItem, status: 'new' | 'done') => {
    try { await api.inboxStatus(it.id, status); toast.success(status === 'done' ? 'Marked as handled' : 'Moved back to new'); setOpen(null); load() } catch (e: any) { toast.error(e.message) }
  }
  const remove = async (it: InboxItem) => {
    if (!confirm(`Delete this ${'entry'} from ${it.name}? This can’t be undone.`)) return
    try { await api.inboxDelete(it.id); toast.success('Deleted'); setOpen(null); load() } catch (e: any) { toast.error(e.message) }
  }
  const exportCsv = () => {
    const rows = items ?? []
    const keys: string[] = Array.from(new Set(rows.flatMap((r) => Object.keys(r.fields))))
    const head = ['Received', 'Status', 'Name', 'Email', 'Phone', ...keys]
    const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [head, ...rows.map((r) => [when(r.createdAt), r.status === 'new' ? 'New' : 'Handled', r.name, r.email, r.phone, ...keys.map((k) => r.fields[k] ?? '')])].map((l) => l.map(esc).join(',')).join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }))
    a.download = `al-najah-${kind}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  const info = KINDS.find((k) => k.kind === kind)!
  return (
    <div className="max-w-6xl">
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-[#153c35]">Inbox</h1>
        {!!items?.length && <button onClick={exportCsv} className="inline-flex items-center gap-1 rounded-md border bg-white px-3 py-2 text-sm hover:bg-slate-50"><Download size={15} /> Download as Excel (CSV)</button>}
      </div>
      <p className="mb-5 text-sm text-slate-500">Everything visitors send from the website. Each one is also emailed to the clinic as before. Mark it as handled once someone has replied or called back.</p>

      <div className="mb-4 flex flex-wrap gap-2">
        {KINDS.map(({ kind: k, label, icon: Icon }) => (
          <button key={k} onClick={() => { setKind(k); setOpen(null) }}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${kind === k ? 'border-[#153c35] bg-[#153c35] text-white' : 'bg-white text-slate-700 hover:border-[#153c35]'}`}>
            <Icon size={16} /> {label}
            {counts[k] > 0 && <span className={`rounded-full px-2 text-xs ${kind === k ? 'bg-[#e3d3ad] text-[#153c35]' : 'bg-amber-400 text-white'}`}>{counts[k]} new</span>}
          </button>
        ))}
      </div>

      <div className="rounded-xl border bg-white shadow-sm">
        {!items ? <p className="p-6 text-slate-500">Loading…</p> : list.length === 0 ? (
          <p className="p-10 text-center text-slate-500">{items.length ? 'Everything here has been handled.' : info.empty}</p>
        ) : (
          <ul className="divide-y">
            {list.map((it) => (
              <li key={it.id}>
                <button onClick={() => setOpen(it)} className="flex w-full items-center gap-4 px-5 py-3 text-left hover:bg-slate-50">
                  <span className={`size-2.5 shrink-0 rounded-full ${it.status === 'new' ? 'bg-amber-400' : 'bg-slate-200'}`} title={it.status === 'new' ? 'New' : 'Handled'} />
                  <span className="w-48 shrink-0 truncate font-medium text-slate-900">{it.name || '(no name)'}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-600">{it.summary}</span>
                  {it.fileName && <FileText size={15} className="shrink-0 text-slate-400" />}
                  {!it.emailSent && <span title="The email to the clinic failed. This is the only copy."><AlertTriangle size={15} className="shrink-0 text-red-500" /></span>}
                  <span className="w-40 shrink-0 text-right text-xs text-slate-500">{when(it.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {doneCount > 0 && (
        <button onClick={() => setShowDone((v) => !v)} className="mt-3 text-sm text-slate-500 underline-offset-2 hover:underline">
          {showDone ? 'Hide handled ones' : `Show ${doneCount} handled`}
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={() => setOpen(null)}>
          <div className="h-full w-full max-w-lg overflow-y-auto bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1 flex items-start justify-between">
              <h2 className="text-xl font-semibold text-[#153c35]">{open.name}</h2>
              <button onClick={() => setOpen(null)}><X size={18} /></button>
            </div>
            <p className="mb-4 text-sm text-slate-500">{info.label.replace(/s$/, '')} · {when(open.createdAt)}</p>
            {!open.emailSent && <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">The email to the clinic didn’t go out for this one, so it’s only here. Please follow up from this page.</p>}
            <div className="mb-5 flex flex-wrap gap-2">
              {open.email && <a href={`mailto:${open.email}`} className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm hover:bg-slate-50"><Mail size={15} /> {open.email}</a>}
              {open.phone && <a href={`tel:${open.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm hover:bg-slate-50"><Phone size={15} /> {open.phone}</a>}
              {open.fileName && <a href={api.inboxFileUrl(open.id)} className="inline-flex items-center gap-1 rounded-md border border-[#153c35] px-3 py-1.5 text-sm text-[#153c35] hover:bg-[#153c35]/5"><Download size={15} /> {open.fileName}</a>}
            </div>
            <dl className="divide-y rounded-lg border text-sm">
              {Object.entries(open.fields).filter(([, v]) => v !== '').map(([k, v]) => (
                <div key={k} className="grid grid-cols-3 gap-3 px-3 py-2">
                  <dt className="text-slate-500">{k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())}</dt>
                  <dd className="col-span-2 whitespace-pre-wrap break-words text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex items-center justify-between">
              {open.status === 'new'
                ? <button onClick={() => setStatus(open, 'done')} className="inline-flex items-center gap-1 rounded-md bg-[#153c35] px-4 py-2 text-sm font-medium text-white"><Check size={15} /> Mark as handled</button>
                : <button onClick={() => setStatus(open, 'new')} className="inline-flex items-center gap-1 rounded-md border px-4 py-2 text-sm"><RotateCcw size={15} /> Move back to new</button>}
              <button onClick={() => remove(open)} className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50"><Trash2 size={15} /> Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
