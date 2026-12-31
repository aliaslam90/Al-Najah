import { useCallback, useEffect, useState } from 'react'
import { Toaster, toast } from 'sonner'
import { LogOut, Image as ImageIcon, Users, UserCircle, ScrollText, Send, ExternalLink, Inbox, FileCheck } from 'lucide-react'
import { api, setCsrf, setUnauthorizedHandler, type DocSummary, type User } from './api'
import { LoginScreen, SetupScreen } from './AuthScreens'
import { DocEditor } from './DocEditor'
import { InboxPage } from './InboxPage'
import { FilesPage } from './FilesPage'
import type { InboxCounts, Integrity } from './api'
import { MediaLibraryPage } from './MediaLibrary'
import { AccountPage, AuditPage, UsersPage } from './AdminScreens'
import { docInfo, docOrder, GROUP_ORDER, GROUP_LABEL, RETIRED_DOCS } from './registry'

/** Pop-up messages: black and white, red only for errors. */
const TOAST = { classNames: { error: '!text-red-700' } }

/** Hash routes: #/doc/page:home, #/media, #/users, #/account, #/audit, #/setup?token=… */
function useHashRoute() {
  const [hash, setHash] = useState(() => window.location.hash.slice(1) || '/')
  useEffect(() => {
    const h = () => setHash(window.location.hash.slice(1) || '/')
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  return hash
}
const go = (to: string) => { window.location.hash = to }

export default function App() {
  const route = useHashRoute()
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [docs, setDocs] = useState<DocSummary[]>([])

  const [files, setFiles] = useState<Integrity | null>(null)
  const ready = !!user
  const [inbox, setInbox] = useState<InboxCounts | null>(null)
  const loadInbox = useCallback(() => api.inboxCounts().then((r) => setInbox(r.counts)).catch(() => {}), [])
  const loadDocs = useCallback(() => api.docs().then((r) => setDocs(r.docs.filter((d) => !RETIRED_DOCS.has(d.key)))).catch(() => {}), [])

  useEffect(() => {
    setUnauthorizedHandler(() => { setUser(null); toast.error('Your session ended. Please sign in again.') })
    api.me().then((r) => { setCsrf(r.csrf); setUser(r.user) }).catch(() => {}).finally(() => setChecking(false))
  }, [])
  useEffect(() => { if (ready) { loadDocs(); loadInbox() } }, [ready, loadDocs, loadInbox])
  useEffect(() => { if (ready && user?.role === 'admin') api.integrity().then(setFiles).catch(() => {}) }, [ready, user?.role])
  // New form submissions show up without reloading
  useEffect(() => { if (!ready) return; const t = setInterval(loadInbox, 60000); return () => clearInterval(t) }, [ready, loadInbox])

  if (route.startsWith('/setup')) {
    const token = new URLSearchParams(route.split('?')[1] || '').get('token') || ''
    return <SetupScreen token={token} onDone={() => go('/')} />
  }
  if (checking) return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading…</div>
  if (!user) return <><LoginScreen onLogin={setUser} /><Toaster toastOptions={TOAST} /></>

  const signOut = async () => { await api.logout().catch(() => {}); setUser(null) }

  const pending = docs.filter((d) => d.hasUnpublished)
  const grouped = GROUP_ORDER.map((g) => ({ g, items: docs.filter((d) => docInfo(d.key).group === g).sort((a, b) => docOrder(a.key) - docOrder(b.key)) })).filter((x) => x.items.length)
  const docKey = route.startsWith('/doc/') ? decodeURIComponent(route.slice(5)) : route === '/' ? 'page:home' : null
  const navCls = (active: boolean) => `flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-left text-sm ${active ? 'bg-white/15 font-medium text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'}`

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col bg-[#1a1a1a] text-white">
        <div className="flex items-center gap-2 px-5 py-5">
          <img src="/assets/icons/favicon-512.png" alt="" className="h-8 w-8" />
          <div className="leading-tight"><div className="font-semibold">Al Najah Dental Lab</div><div className="text-xs text-white/60">Content manager</div></div>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {inbox && (
            <button className={navCls(route === '/inbox')} onClick={() => go('/inbox')}>
              <Inbox size={15} /> <span className="flex-1">Inbox</span>
              {(inbox.case + inbox.newsletter) > 0 && <span className="rounded-full bg-[#ffffff] px-2 text-xs font-semibold text-[#1a1a1a]">{inbox.case + inbox.newsletter}</span>}
            </button>
          )}
          {pending.length > 0 && (
            <div className="rounded-lg bg-white/10 p-3 text-xs text-neutral-100">
              <div className="mb-2">{pending.length} page(s) have saved changes that aren’t live yet.</div>
              <button className="inline-flex w-full items-center justify-center gap-1 rounded-md bg-[#ffffff] px-3 py-1.5 text-sm font-medium text-[#1a1a1a]" onClick={async () => {
                if (!confirm(`Put ${pending.length} page(s) live now?`)) return
                try { const r = await api.publish(); toast.success(`Published ${r.published.length} page(s)`); loadDocs() } catch (e: any) { toast.error(e.message) }
              }}><Send size={14} /> Publish all</button>
            </div>
          )}
          {grouped.map(({ g, items }) => (
            <div key={g}>
              <div className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/45">{GROUP_LABEL[g]}</div>
              {items.map((d) => (
                <button key={d.key} className={navCls(docKey === d.key || (d.key === 'page:home' && route === '/'))} onClick={() => go('/doc/' + encodeURIComponent(d.key))}>
                  <span className="flex-1 truncate">{docInfo(d.key).title}</span>
                  {d.hasUnpublished && <span className="size-2 rounded-full bg-white" title="Unpublished changes" />}
                </button>
              ))}
            </div>
          ))}
          <div>
            <div className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-white/45">Settings & team</div>
            <button className={navCls(route === '/media')} onClick={() => go('/media')}><ImageIcon size={15} /> Images & videos</button>
            {user.role === 'admin' && <button className={navCls(route === '/users')} onClick={() => go('/users')}><Users size={15} /> Users & logins</button>}
            {user.role === 'admin' && <button className={navCls(route === '/audit')} onClick={() => go('/audit')}><ScrollText size={15} /> Activity log</button>}
            {user.role === 'admin' && <button className={navCls(route === '/files')} onClick={() => go('/files')}><FileCheck size={15} /> <span className="flex-1">File check</span>{!!files?.issues.length && <span className="rounded-full bg-red-600 px-2 text-xs font-semibold text-white">{files.issues.length}</span>}</button>}
            <button className={navCls(route === '/account')} onClick={() => go('/account')}><UserCircle size={15} /> My account</button>
          </div>
        </nav>
        <div className="border-t border-white/10 p-3">
          <div className="truncate px-2 text-xs text-white/60">{user.email}</div>
          <button className={navCls(false)} onClick={signOut}><LogOut size={15} /> Sign out</button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-8 pb-16 pt-6">
        {route === '/inbox' && user.role === 'admin' ? <InboxPage onCounts={setInbox} />
          : docKey ? <DocEditor docKey={docKey} user={user} onChanged={loadDocs} />
          : route === '/media' ? <MediaLibraryPage />
          : route === '/users' && user.role === 'admin' ? <UsersPage me={user} />
          : route === '/audit' && user.role === 'admin' ? <AuditPage />
          : route === '/files' && user.role === 'admin' ? <FilesPage onResult={setFiles} />
          : route === '/account' ? <AccountPage me={user} onMe={setUser} />
          : (
            <div className="max-w-3xl space-y-6">
              <h1 className="text-2xl font-semibold text-[#1a1a1a]">Welcome{user.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
              <div className="rounded-xl border bg-white p-6">
                <h2 className="mb-2 font-semibold">How it works</h2>
                <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
                  <li>Pick a page or list on the left and change the text or images. Every field has English and Arabic.</li>
                  <li><b>Save draft</b> keeps your work without changing the website.</li>
                  <li><b>Publish</b> puts it live straight away. Every published version is kept under <b>History</b>.</li>
                </ol>
              </div>
              <div className="rounded-xl border bg-white p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">Unpublished changes ({pending.length})</h2>
                  {pending.length > 0 && (
                    <button className="inline-flex items-center gap-1 rounded-md bg-[#1a1a1a] px-3 py-2 text-sm text-white" onClick={async () => {
                      if (!confirm(`Publish ${pending.length} item(s) now?`)) return
                      try { const r = await api.publish(); toast.success(`Published ${r.published.length} item(s)`); loadDocs() } catch (e: any) { toast.error(e.message) }
                    }}><Send size={14} /> Publish all</button>
                  )}
                </div>
                {pending.length === 0 ? <p className="mt-2 text-sm text-slate-500">Everything is live.</p> : (
                  <ul className="mt-3 divide-y text-sm">{pending.map((d) => <li key={d.key}><button className="w-full py-2 text-left hover:text-[#1a1a1a]" onClick={() => go('/doc/' + encodeURIComponent(d.key))}>{docInfo(d.key).title} <span className="text-slate-400">· {docInfo(d.key).group}</span></button></li>)}</ul>
                )}
              </div>
              <a href="/" target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm text-[#1a1a1a] underline"><ExternalLink size={14} /> Open the website</a>
            </div>
          )}
      </main>
      <Toaster position="top-right" toastOptions={TOAST} />
    </div>
  )
}
