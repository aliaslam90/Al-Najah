import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Copy, ShieldCheck } from 'lucide-react'
import { api, type Role, type User } from './api'
import { PasswordRules } from './AuthScreens'

const card = 'rounded-xl border bg-white p-6'
const field = 'mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm'
const btn = 'rounded-md bg-[#153c35] px-4 py-2 text-sm font-medium text-white hover:bg-[#153c35]/90 disabled:opacity-50'
const fmt = (d: string | null) => (d ? new Date(d + 'Z').toLocaleString() : '—')

function LinkBox({ link }: { link: string }) {
  return (
    <div className="mt-3 rounded-md bg-emerald-50 p-3 text-sm text-emerald-900">
      Send this one-time link to the person (valid 72 hours). They choose their own password with it; you never see it.
      <div className="mt-2 flex gap-2">
        <input readOnly className="flex-1 rounded border bg-white px-2 py-1 font-mono text-xs" value={link} onFocus={(e) => e.target.select()} />
        <button className="rounded border bg-white px-2" onClick={() => { navigator.clipboard.writeText(link); toast.success('Copied') }}><Copy size={14} /></button>
      </div>
    </div>
  )
}

export function UsersPage({ me }: { me: User }) {
  const [users, setUsers] = useState<any[]>([])
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<Role>('editor')
  const [link, setLink] = useState('')
  const load = () => api.users().then((r) => setUsers(r.users)).catch((e) => toast.error(e.message))
  useEffect(() => { load() }, [])
  const act = async (id: number, patch: Record<string, unknown>, msg: string) => {
    try { const r = await api.updateUser(id, patch); if (r.setupLink) setLink(r.setupLink); toast.success(msg); load() } catch (e: any) { toast.error(e.message) }
  }
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-[#153c35]">Users</h1>
      <div className={card}>
        <h2 className="mb-1 font-semibold">Invite someone</h2>
        <p className="mb-4 text-sm text-slate-500"><b>Admins</b> can do everything, including users and settings. <b>Editors</b> can edit and publish pages, lists and images.</p>
        <form className="grid gap-3 md:grid-cols-[1fr_1fr_140px_auto]" onSubmit={async (e) => {
          e.preventDefault()
          try { const r = await api.invite(email, name, role); setLink(r.setupLink); setEmail(''); setName(''); load() } catch (e: any) { toast.error(e.message) }
        }}>
          <input className={field} type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={field} placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <select className={field} value={role} onChange={(e) => setRole(e.target.value as Role)}><option value="editor">Editor</option><option value="admin">Admin</option></select>
          <button className={btn + ' mt-1'}>Invite</button>
        </form>
        {link && <LinkBox link={link} />}
      </div>
      <div className={card + ' overflow-x-auto p-0'}>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">User</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3">Last sign-in</th><th className="p-3"></th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="p-3"><div className="font-medium">{u.name || u.email}</div><div className="text-xs text-slate-500">{u.email}</div></td>
                <td className="p-3">
                  <select disabled={u.id === me.id} className="rounded border px-2 py-1" value={u.role} onChange={(e) => act(u.id, { role: e.target.value }, 'Role updated')}><option value="editor">Editor</option><option value="admin">Admin</option></select>
                </td>
                <td className="p-3 text-xs">
                  {!u.active ? <span className="text-red-600">Disabled</span> : u.invitePending ? <span className="text-amber-600">Invite pending</span> : u.locked ? <span className="text-red-600">Locked</span> : <span className="text-emerald-600">Active</span>}
                  {u.totpEnabled && <span className="ml-2 inline-flex items-center gap-0.5 text-slate-500"><ShieldCheck size={12} />2FA</span>}
                </td>
                <td className="p-3 text-xs text-slate-500">{fmt(u.lastLogin)}</td>
                <td className="space-x-1 whitespace-nowrap p-3 text-right">
                  {u.locked && <button className="rounded border px-2 py-1 text-xs" onClick={() => act(u.id, { unlock: true }, 'Unlocked')}>Unlock</button>}
                  {u.id !== me.id && <>
                    <button className="rounded border px-2 py-1 text-xs" onClick={() => act(u.id, { resetPassword: true }, 'New setup link created')}>Reset password</button>
                    {u.totpEnabled && <button className="rounded border px-2 py-1 text-xs" onClick={() => confirm('Turn off 2FA for this user?') && act(u.id, { reset2fa: true }, '2FA reset')}>Reset 2FA</button>}
                    <button className="rounded border px-2 py-1 text-xs" onClick={() => act(u.id, { active: !u.active }, u.active ? 'Disabled' : 'Enabled')}>{u.active ? 'Disable' : 'Enable'}</button>
                    <button className="rounded border px-2 py-1 text-xs text-red-600" onClick={async () => { if (confirm(`Delete ${u.email}?`)) { try { await api.deleteUser(u.id); load() } catch (e: any) { toast.error(e.message) } } }}>Delete</button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function AccountPage({ me, onMe }: { me: User; onMe: (u: User) => void }) {
  const [cur, setCur] = useState('')
  const [pw, setPw] = useState('')
  const [enroll, setEnroll] = useState<{ secret: string; uri: string } | null>(null)
  const [code, setCode] = useState('')
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold text-[#153c35]">My account</h1>
      <div className={card}>
        <div className="text-sm text-slate-600">{me.name} · {me.email} · <span className="capitalize">{me.role}</span></div>
      </div>
      <form className={card + ' space-y-3'} onSubmit={async (e) => {
        e.preventDefault()
        try { await api.changePassword(cur, pw); setCur(''); setPw(''); toast.success('Password changed. Other devices were signed out.') } catch (e: any) { toast.error(e.message) }
      }}>
        <h2 className="font-semibold">Change password</h2>
        <input className={field} type="password" autoComplete="current-password" placeholder="Current password" required value={cur} onChange={(e) => setCur(e.target.value)} />
        <input className={field} type="password" autoComplete="new-password" placeholder="New password" required value={pw} onChange={(e) => setPw(e.target.value)} />
        <PasswordRules />
        <button className={btn}>Change password</button>
      </form>
      <div className={card + ' space-y-3'}>
        <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck size={18} /> Two-step verification</h2>
        {me.totpEnabled ? <p className="text-sm text-emerald-700">On. You'll be asked for a code from your authenticator app each time you sign in.</p> : !enroll ? (
          <>
            <p className="text-sm text-slate-600">Adds a 6-digit code from an app such as Google Authenticator or Microsoft Authenticator when you sign in. {me.role === 'admin' && <b>Strongly recommended for admins.</b>}</p>
            <button className={btn} onClick={async () => { try { setEnroll(await api.enroll2fa()) } catch (e: any) { toast.error(e.message) } }}>Turn on</button>
          </>
        ) : (
          <form className="space-y-3" onSubmit={async (e) => {
            e.preventDefault()
            try { await api.confirm2fa(code); toast.success('Two-step verification is on'); onMe({ ...me, totpEnabled: true }); setEnroll(null) } catch (e: any) { toast.error(e.message) }
          }}>
            <p className="text-sm text-slate-600">In your authenticator app choose <b>Add account → Enter a setup key</b>, and type this key:</p>
            <code className="block select-all rounded bg-slate-100 p-3 text-center text-base tracking-widest">{enroll.secret.match(/.{1,4}/g)?.join(' ')}</code>
            <p className="text-xs text-slate-500">On a phone you can also <a className="underline" href={enroll.uri}>open it directly in the app</a>.</p>
            <input className={field + ' max-w-[200px] text-center tracking-[0.3em]'} inputMode="numeric" maxLength={6} placeholder="123456" required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
            <button className={btn}>Confirm code</button>
          </form>
        )}
      </div>
    </div>
  )
}

export function AuditPage() {
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => { api.audit().then((r) => setRows(r.entries)).catch((e) => toast.error(e.message)) }, [])
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-[#153c35]">Activity log</h1>
      <div className={card + ' overflow-x-auto p-0'}>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">What</th><th className="p-3">Item</th><th className="p-3">IP</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id} className="border-t"><td className="p-3 text-xs text-slate-500">{fmt(r.at)}</td><td className="p-3">{r.user || 'system'}</td><td className="p-3">{r.action.replace(/_/g, ' ')}</td><td className="max-w-xs truncate p-3 text-xs">{r.target}</td><td className="p-3 text-xs text-slate-400">{r.ip}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}
