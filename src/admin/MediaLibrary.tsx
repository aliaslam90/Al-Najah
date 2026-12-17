import { useEffect, useRef, useState } from 'react'
import { Upload, Trash2, X, Check } from 'lucide-react'
import { api, type Media } from './api'
import { toast } from 'sonner'

function useMedia() {
  const [items, setItems] = useState<Media[]>([])
  const [loading, setLoading] = useState(true)
  const load = () => api.media().then((r) => setItems(r.media)).catch((e) => toast.error(e.message)).finally(() => setLoading(false))
  useEffect(() => { load() }, [])
  return { items, setItems, loading, reload: load }
}

const isVideo = (m: Media) => m.kind === 'video' || m.url.endsWith('.mp4')
function Thumb({ m, className }: { m: Media; className: string }) {
  return isVideo(m) ? <video src={m.url} className={className + ' bg-black'} muted preload="metadata" /> : <img src={m.url} alt={m.altEn} className={className} loading="lazy" />
}

function UploadButton({ onUploaded, kind }: { onUploaded: (m: Media) => void; kind?: 'image' | 'video' }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    for (const f of Array.from(files)) {
      try { onUploaded((await api.upload(f)).media); toast.success(`Uploaded ${f.name}`) }
      catch (e: any) { toast.error(`${f.name}: ${e.message}`) }
    }
    setBusy(false)
    if (ref.current) ref.current.value = ''
  }
  return (
    <>
      <input ref={ref} type="file" accept={kind === 'video' ? 'video/mp4' : kind === 'image' ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,video/mp4'} multiple hidden onChange={(e) => onFiles(e.target.files)} />
      <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="inline-flex items-center gap-2 rounded-md bg-[#153c35] px-4 py-2 text-sm font-medium text-white hover:bg-[#153c35]/90 disabled:opacity-60">
        <Upload size={16} /> {busy ? 'Uploading…' : kind === 'video' ? 'Upload video' : kind === 'image' ? 'Upload image' : 'Upload'}
      </button>
    </>
  )
}

const size = (b: number) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.round(b / 1e3) + ' KB')

export function MediaLibraryPage() {
  const { items, setItems, loading } = useMedia()
  const [sel, setSel] = useState<Media | null>(null)
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#153c35]">Media library</h1>
          <p className="text-sm text-slate-500">Images (JPEG, PNG or WebP, up to 10 MB) and videos (MP4, up to 60 MB).</p>
        </div>
        <UploadButton onUploaded={(m) => setItems((x) => [m, ...x])} />
      </div>
      {loading ? <p className="text-slate-500">Loading…</p> : items.length === 0 ? (
        <p className="rounded-lg border border-dashed p-10 text-center text-slate-500">No uploads yet. Images already on the site keep working; upload new ones here.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((m) => (
            <button key={m.id} type="button" onClick={() => setSel(m)} className="group overflow-hidden rounded-lg border bg-white text-left hover:ring-2 hover:ring-[#153c35]/30">
              <Thumb m={m} className="aspect-[4/3] w-full bg-slate-50 object-cover" />
              <div className="truncate px-2 py-1.5 text-xs text-slate-600">{m.name || m.url.split('/').pop()}</div>
            </button>
          ))}
        </div>
      )}
      {sel && (
        <MediaDetails
          media={sel}
          onClose={() => setSel(null)}
          onSaved={(m) => { setItems((x) => x.map((i) => (i.id === m.id ? m : i))); setSel(m) }}
          onDeleted={() => { setItems((x) => x.filter((i) => i.id !== sel.id)); setSel(null) }}
        />
      )}
    </div>
  )
}

function MediaDetails({ media, onClose, onSaved, onDeleted }: { media: Media; onClose: () => void; onSaved: (m: Media) => void; onDeleted: () => void }) {
  const [altEn, setAltEn] = useState(media.altEn)
  const [altAr, setAltAr] = useState(media.altAr)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex justify-between"><h2 className="font-semibold">{isVideo(media) ? 'Video' : 'Image'} details</h2><button onClick={onClose}><X size={18} /></button></div>
 {isVideo(media) ? <video src={media.url} controls className="mb-4 max-h-72 w-full rounded bg-black" /> : <img src={media.url} alt="" className="mb-4 max-h-72 w-full rounded bg-slate-50 object-contain" />}
        <p className="mb-1 text-xs text-slate-500">{isVideo(media) ? 'Video' : `${media.width}×${media.height}`} · {size(media.bytes)} · <code>{media.url}</code></p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="text-sm">Description (English, for screen readers)<input className="mt-1 w-full rounded border px-2 py-1.5" value={altEn} onChange={(e) => setAltEn(e.target.value)} /></label>
          <label className="text-sm">الوصف (Arabic)<input dir="rtl" className="mt-1 w-full rounded border px-2 py-1.5" value={altAr} onChange={(e) => setAltAr(e.target.value)} /></label>
        </div>
        <div className="mt-5 flex justify-between">
          <button className="inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm text-red-600 hover:bg-red-50" onClick={async () => {
            if (!confirm('Delete this file permanently?')) return
            try { await api.deleteMedia(media.id); toast.success('Deleted'); onDeleted() } catch (e: any) { toast.error(e.message) }
          }}><Trash2 size={15} /> Delete</button>
          <button className="rounded-md bg-[#153c35] px-4 py-2 text-sm text-white" onClick={async () => {
            try { onSaved((await api.updateMedia(media.id, altEn, altAr)).media); toast.success('Saved') } catch (e: any) { toast.error(e.message) }
          }}>Save</button>
        </div>
      </div>
    </div>
  )
}

export function MediaPicker({ onPick, onClose, kind = 'image' }: { onPick: (url: string) => void; onClose: () => void; kind?: 'image' | 'video' }) {
  const { items: all, setItems, loading } = useMedia()
  const items = all.filter((m) => (kind === 'video') === isVideo(m))
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b p-4">
          <h2 className="font-semibold">{kind === 'video' ? 'Choose a video' : 'Choose an image'}</h2>
          <div className="flex items-center gap-3"><UploadButton kind={kind} onUploaded={(m) => setItems((x) => [m, ...x])} /><button onClick={onClose}><X size={18} /></button></div>
        </div>
        <div className="overflow-y-auto p-4">
          {loading ? <p className="text-slate-500">Loading…</p> : items.length === 0 ? <p className="p-8 text-center text-slate-500">{kind === 'video' ? 'Upload a video to use it here.' : 'Upload an image to use it here.'}</p> : (
            <div className="grid grid-cols-3 gap-3 md:grid-cols-5">
              {items.map((m) => (
                <button key={m.id} type="button" onClick={() => onPick(m.url)} className="group relative overflow-hidden rounded-lg border hover:ring-2 hover:ring-[#153c35]">
                  <Thumb m={m} className="aspect-square w-full object-cover" />
                  <span className="absolute right-1 top-1 hidden rounded-full bg-[#153c35] p-1 text-white group-hover:block"><Check size={12} /></span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
