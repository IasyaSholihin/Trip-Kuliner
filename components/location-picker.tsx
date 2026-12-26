'use client'

import { useEffect, useState, type FormEvent } from 'react'
import dynamic from 'next/dynamic'
import { Loader2, Search } from 'lucide-react'
import { Modal } from '@/components/modal'
import { geocode, geocodePlace, parseCoords, type LatLng } from '@/lib/geo'

const PickerMap = dynamic(() => import('./picker-map'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface" />,
})

const DEFAULT_CENTER: LatLng = { lat: -2.5, lng: 118 }

export function LocationPickerModal({
  open,
  onClose,
  initial,
  query,
  onPick,
}: {
  open: boolean
  onClose: () => void
  initial: LatLng | null
  query: { place?: string | null; city?: string | null }
  onPick: (p: LatLng) => void
}) {
  const [value, setValue] = useState<LatLng | null>(null)
  const [center, setCenter] = useState<LatLng | null>(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setValue(initial)
    setCenter(initial)
    setText('')
    setMsg(null)
    if (!initial) {
      geocodePlace(query.place, query.city).then((g) => {
        if (!cancelled) setCenter(g ?? DEFAULT_CENTER)
      })
    }
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  async function cari(e: FormEvent) {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setMsg(null)
    const parsed = parseCoords(t)
    if (parsed) {
      setValue(parsed)
      return
    }
    if (/goo\.gl|maps\.app|g\.co\/kgs/i.test(t)) {
      return setMsg('Tautan pendek tidak bisa dibaca. Buka tautannya dulu, lalu salin alamat panjang dari bilah alamat browser, atau salin koordinatnya.')
    }
    setBusy(true)
    const city = query.city?.trim()
    const g = await geocode(city && !t.toLowerCase().includes(city.toLowerCase()) ? `${t}, ${city}` : t)
    setBusy(false)
    if (!g) return setMsg('Tempat tidak ditemukan. Coba kata kunci lain, atau ketuk langsung di peta.')
    setValue(g)
  }

  function simpan() {
    if (!value) return
    onPick(value)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title="Atur titik di peta">
      <p className="mb-3 text-sm text-muted">
        Ketuk peta untuk menaruh pin, lalu geser sampai pas. Bisa juga cari tempat, atau tempel tautan Google Maps (alamat panjang) atau koordinat.
      </p>

      <form onSubmit={cari} className="mb-3 flex gap-2">
        <input
          className="input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Cari tempat, tautan Google Maps, atau -0.48, 117.13"
          aria-label="Cari tempat atau tempel tautan"
        />
        <button type="submit" disabled={busy} className="btn-ghost shrink-0 px-4" aria-label="Cari">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />}
        </button>
      </form>
      {msg && <p className="mb-3 text-sm text-[#F5A397]" role="alert">{msg}</p>}

      <div className="relative isolate h-72 overflow-hidden rounded-xl border border-line bg-surface">
        {center && <PickerMap center={center} value={value} onChange={setValue} />}
      </div>
      <p className="mt-2 text-[12px] text-muted">
        {value ? `Titik: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : 'Belum ada pin. Ketuk peta untuk menaruhnya.'}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className="btn-ghost">Batal</button>
        <button type="button" onClick={simpan} disabled={!value} className="btn-primary">Gunakan titik ini</button>
      </div>
    </Modal>
  )
}
