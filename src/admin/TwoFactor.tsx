import { useState } from 'react'
import { toast } from 'sonner'
import qrcode from 'qrcode-generator'
import { api } from './api'

const btn = 'rounded-md bg-[#1a1a1a] px-4 py-2 text-sm font-medium text-white hover:bg-[#1a1a1a]/90 disabled:opacity-50'
const plain = 'rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50'
const codeField = 'mt-1 block w-full max-w-[200px] rounded-md border border-slate-300 px-3 py-2 text-center text-sm tracking-[0.3em]'

function QrCode({ value }: { value: string }) {
  const qr = qrcode(0, 'M')
  qr.addData(value)
  qr.make()
  return <img src={qr.createDataURL(5, 10)} alt="QR code to scan with your authenticator app" className="mx-auto h-48 w-48" />
}

export function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [saved, setSaved] = useState(false)
  const text = `Al Najah CMS recovery codes\nEach code works once, if you lose your phone.\n\n${codes.join('\n')}\n`
  return (
    <div className="space-y-3">
      <h3 className="font-semibold text-[#1a1a1a]">Save your recovery codes</h3>
      <p className="text-sm text-slate-600">If you lose your phone, one of these codes lets you sign in. Each works once. Keep them somewhere safe, not on the same phone. <b>They won’t be shown again.</b></p>
      <pre className="grid grid-cols-1 gap-1 rounded bg-slate-100 p-3 text-center font-mono text-sm select-all">{codes.join('\n')}</pre>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={plain} onClick={() => navigator.clipboard.writeText(text).then(() => toast.success('Copied'), () => toast.error('Could not copy. Select the codes instead.'))}>Copy</button>
        <a className={plain} download="al-najah-cms-recovery-codes.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(text)}>Download</a>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} /> I have saved these codes</label>
      <button type="button" className={btn} disabled={!saved} onClick={onDone}>Continue</button>
    </div>
  )
}

/** Scan the QR code, type one code, save the recovery codes. */
export function TwoFactorSetup({ onDone }: { onDone: () => void }) {
  const [enroll, setEnroll] = useState<{ secret: string; uri: string } | null>(null)
  const [codes, setCodes] = useState<string[] | null>(null)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const run = async (fn: () => Promise<void>) => {
    setErr(''); setBusy(true)
    try { await fn() } catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }
  const error = err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>
  if (codes) return <RecoveryCodes codes={codes} onDone={onDone} />
  if (!enroll) return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Optional extra protection if your password is ever stolen. You need a free app on your phone, such as <b>Google Authenticator</b> or <b>Microsoft Authenticator</b>. It shows a 6-digit code that you type each time you sign in.</p>
      {error}
      <button type="button" className={btn} disabled={busy} onClick={() => run(async () => setEnroll(await api.enroll2fa()))}>Start</button>
    </div>
  )
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(async () => { setCodes((await api.confirm2fa(code)).recoveryCodes) }) }}>
      <p className="text-sm text-slate-600">1. In the app, choose to add an account and scan this:</p>
      <QrCode value={enroll.uri} />
      <details className="text-sm text-slate-600">
        <summary className="cursor-pointer">Can’t scan it?</summary>
        <p className="mt-2">Choose “Enter a setup key” in the app and type:</p>
        <code className="mt-1 block select-all break-words rounded bg-slate-100 p-3 text-center tracking-widest">{enroll.secret.match(/.{1,4}/g)?.join(' ')}</code>
        <p className="mt-1">On your phone now? <a className="underline" href={enroll.uri}>Open it in the app</a>.</p>
      </details>
      <label className="block text-sm text-slate-600">2. Type the 6-digit code the app shows:
        <input className={codeField} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      </label>
      {error}
      <button className={btn} disabled={busy || code.length !== 6}>Turn on</button>
    </form>
  )
}

export function NewRecoveryCodes() {
  const [codes, setCodes] = useState<string[] | null>(null)
  const [code, setCode] = useState('')
  if (codes) return <RecoveryCodes codes={codes} onDone={() => { setCodes(null); setCode('') }} />
  return (
    <form className="space-y-2" onSubmit={async (e) => {
      e.preventDefault()
      try { setCodes((await api.newRecoveryCodes(code)).recoveryCodes) } catch (e: any) { toast.error(e.message) }
    }}>
      <label className="block text-sm text-slate-600">Lost your recovery codes? Type a code from your app to make new ones. The old ones stop working.
        <input className={codeField} inputMode="numeric" maxLength={6} placeholder="123456" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
      </label>
      <button className={plain}>Make new recovery codes</button>
    </form>
  )
}
