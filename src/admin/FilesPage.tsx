import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ShieldAlert, ShieldCheck } from 'lucide-react'
import { api, type Integrity } from './api'

const LABEL = { changed: 'Changed', missing: 'Missing', added: 'New, unknown' }

export function FilesPage({ onResult }: { onResult: (r: Integrity) => void }) {
  const [r, setR] = useState<Integrity | null>(null)
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<Integrity>, msg?: string) => {
    setBusy(true)
    try { const x = await fn(); setR(x); onResult(x); if (msg) toast.success(msg) } catch (e: any) { toast.error(e.message) } finally { setBusy(false) }
  }
  useEffect(() => { run(api.integrity) }, [])
  const approvable = r?.issues.some((i) => i.approvable)
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold text-[#1a1a1a]">File check</h1>
      <p className="text-sm text-slate-600">Checks that nobody has changed or added files on the website. It runs by itself once a day when an admin opens the CMS.</p>
      <div className="space-y-4 rounded-xl border bg-white p-6">
        {!r ? <p className="text-sm text-slate-500">Checking…</p> : !r.available ? <p className="text-sm text-neutral-900">File checking isn’t set up in this copy of the website.</p>
          : r.issues.length === 0 ? <p className="flex items-center gap-2 text-neutral-700"><ShieldCheck size={18} /> No unexpected changes. {r.checked} files checked.</p>
          : <>
            <p className="flex items-center gap-2 text-red-700"><ShieldAlert size={18} /> {r.issues.length} file(s) need a look. If you didn’t expect this, tell your website developer.</p>
            <ul className="divide-y text-sm">{r.issues.map((i) => <li key={i.type + i.file} className="flex gap-3 py-2"><span className="w-28 shrink-0 text-red-700">{LABEL[i.type]}</span><code className="break-all">{i.file}</code></li>)}</ul>
          </>}
        {r && <p className="text-xs text-slate-500">Last check: {new Date(r.at + 'Z').toLocaleString()}</p>}
        <div className="flex flex-wrap gap-2">
          <button className="rounded-md bg-[#1a1a1a] px-4 py-2 text-sm font-medium text-white disabled:opacity-50" disabled={busy} onClick={() => run(api.integrityScan, 'Check finished')}>Check now</button>
          {approvable && <button className="rounded-md border px-4 py-2 text-sm disabled:opacity-50" disabled={busy} onClick={() => confirm('Only do this if you or your developer changed the server settings. Mark them as expected?') && run(api.integrityApprove, 'Marked as expected')}>These settings changes were ours</button>}
        </div>
      </div>
    </div>
  )
}
