import { useState } from 'react'
import { api, setCsrf, type User } from './api'

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#1a1a1a] to-[#4b4b4b] p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <img src="/assets/icons/favicon-512.png" alt="" className="h-9 w-9" />
          <div><div className="text-xs uppercase tracking-wide text-slate-400">Al Najah Dental Lab</div><h1 className="text-lg font-semibold text-[#1a1a1a]">{title}</h1></div>
        </div>
        {children}
      </div>
    </div>
  )
}

const field = 'mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#1a1a1a] focus:outline-none focus:ring-2 focus:ring-[#1a1a1a]/15'
const primary = 'w-full rounded-md bg-[#1a1a1a] py-2.5 text-sm font-medium text-white hover:bg-[#1a1a1a]/90 disabled:opacity-60'

export function LoginScreen({ onLogin }: { onLogin: (u: User) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'password' | 'code'>('password')
  const [recovery, setRecovery] = useState(false)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      if (step === 'password') {
        const r = await api.login(email, password)
        setCsrf(r.csrf)
        setPassword('')
        if (r.needs2fa) setStep('code')
        else if (r.user) onLogin(r.user)
      } else {
        const r = await api.verify2fa(code)
        setCsrf(r.csrf)
        onLogin(r.user)
      }
    } catch (e: any) {
      setErr(e.message)
      if (step === 'code' && /expired|Not signed/.test(e.message)) setStep('password')
    } finally { setBusy(false) }
  }

  return (
    <Shell title={step === 'password' ? 'Sign in to the CMS' : 'Two-step verification'}>
      <form onSubmit={submit} className="space-y-4">
        {step === 'password' ? (
          <>
            <label className="block text-sm">Email<input className={field} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="block text-sm">Password<input className={field} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          </>
        ) : (
          <>
            <label className="block text-sm">{recovery ? 'One of your recovery codes' : '6-digit code from your authenticator app'}
              {recovery
                ? <input key="r" className={field + ' text-center font-mono'} autoComplete="off" maxLength={24} placeholder="xxxx-xxxx-xxxx-xxxx" required autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
                : <input key="t" className={field + ' text-center text-lg tracking-[0.4em]'} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />}
            </label>
            <button type="button" className="text-sm text-slate-600 underline" onClick={() => { setRecovery(!recovery); setCode(''); setErr('') }}>{recovery ? 'Use my authenticator app' : 'Lost your phone? Use a recovery code'}</button>
          </>
        )}
        {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
        <button className={primary} disabled={busy}>{busy ? 'Please wait…' : step === 'password' ? 'Sign in' : 'Verify'}</button>
      </form>
    </Shell>
  )
}

export function PasswordRules() {
  return <p className="text-xs text-slate-500">At least 12 characters, using three of: lowercase, uppercase, numbers, symbols.</p>
}

export function SetupScreen({ token, onDone }: { token: string; onDone: () => void }) {
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    if (pw !== pw2) return setErr('The two passwords do not match')
    try { await api.setup(token, pw); setDone(true) } catch (e: any) { setErr(e.message) }
  }
  return (
    <Shell title="Set your password">
      {done ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-700">Your password is set. You can sign in now.</p>
          <button className={primary} onClick={onDone}>Go to sign in</button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">New password<input className={field} type="password" autoComplete="new-password" required value={pw} onChange={(e) => setPw(e.target.value)} /></label>
          <label className="block text-sm">Repeat password<input className={field} type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
          <PasswordRules />
          {err && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
          <button className={primary}>Set password</button>
        </form>
      )}
    </Shell>
  )
}
