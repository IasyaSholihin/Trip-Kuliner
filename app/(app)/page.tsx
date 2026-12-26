'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Camera, Heart, MapPin, UserPlus } from 'lucide-react'
import { useSpace } from '@/components/space-provider'
import { useLive } from '@/lib/hooks'
import { createClient } from '@/lib/supabase/client'
import { coverPath, signUrls } from '@/lib/storage'
import { geocodePlace } from '@/lib/geo'
import { daysSince, firstName, formatTanggal } from '@/lib/utils'
import type { MemoryWithPhotos } from '@/lib/types'
import { ErrorBox, Spinner } from '@/components/ui'
import { MemoryCard } from '@/components/memory-card'
import { CopyCode } from '@/components/copy-code'
import { CalendarModal, CalendarTile, type CalItem } from '@/components/month-calendar'
import { MapFullscreen, MapTile } from '@/components/map-tiles'
import type { MapPoint } from '@/components/photo-map'

export default function BerandaPage() {
  const { space, me, partner, creatorOf } = useSpace()
  const [calOpen, setCalOpen] = useState(false)
  const [mapOpen, setMapOpen] = useState(false)
  const tried = useRef<Set<string>>(new Set())

  const { data, loading, error } = useLive(
    async (sb) => {
      const [mem, ph] = await Promise.all([
        sb.from('memories').select('*, lists(name), memory_photos(id,storage_path,created_at)').eq('space_id', space.id),
        sb.from('memory_photos').select('id', { count: 'exact', head: true }).eq('space_id', space.id),
      ])
      if (mem.error) throw mem.error
      const rows = (mem.data ?? []) as MemoryWithPhotos[]
      const visited = rows
        .filter((r) => r.visited)
        .sort((a, b) => (b.memory_date ?? '').localeCompare(a.memory_date ?? '') || b.created_at.localeCompare(a.created_at))
      const planned = rows.filter((r) => !r.visited).sort((a, b) => b.created_at.localeCompare(a.created_at))

      const covers = visited.slice(0, 120).map((r) => coverPath(r.memory_photos)).filter((p): p is string => !!p)
      const urls = await signUrls(sb, covers)
      const urlOf = (r: MemoryWithPhotos) => urls[coverPath(r.memory_photos) ?? '']

      const calItems: CalItem[] = visited
        .filter((r) => r.memory_date)
        .map((r) => ({
          id: r.id,
          title: r.title,
          date: r.memory_date as string,
          place: [r.location_name, r.city].filter(Boolean).join(', '),
          url: urlOf(r),
        }))

      const points: MapPoint[] = visited
        .filter((r) => r.lat != null && r.lng != null)
        .map((r) => ({
          id: r.id,
          lat: r.lat as number,
          lng: r.lng as number,
          title: r.title,
          place: [r.location_name, r.city].filter(Boolean).join(', '),
          photoUrl: urlOf(r),
          date: r.memory_date,
        }))

      const lastRow = visited.find((r) => r.lat != null && r.lng != null)
      const missing = visited
        .filter((r) => (r.lat == null || r.lng == null) && (r.city || r.location_name))
        .map((r) => ({ id: r.id, place: r.location_name, city: r.city }))

      return {
        recent: visited.slice(0, 3),
        planned: planned.slice(0, 3),
        urls,
        calItems,
        points,
        lastLabel: lastRow ? lastRow.city || lastRow.location_name || lastRow.title : '',
        missing,
        visitedCount: visited.length,
        plannedCount: planned.length,
        photos: ph.count ?? 0,
      }
    },
    ['memories', 'memory_photos'],
    space.id,
    'beranda'
  )

  // Kenangan lama yang belum punya koordinat dicari otomatis (maks. 1 permintaan/detik ke OpenStreetMap).
  const missingKey = data?.missing.map((m) => m.id).join(',') ?? ''
  useEffect(() => {
    const todo = (data?.missing ?? []).filter((m) => !tried.current.has(m.id)).slice(0, 6)
    if (todo.length === 0) return
    let cancelled = false
    ;(async () => {
      const sb = createClient()
      for (const m of todo) {
        if (cancelled) return
        tried.current.add(m.id)
        const c = await geocodePlace(m.place, m.city)
        if (c) await sb.from('memories').update({ lat: c.lat, lng: c.lng }).eq('id', m.id)
        await new Promise((r) => setTimeout(r, 1100))
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingKey])

  const together = space.anniversary ? daysSince(space.anniversary) : null

  return (
    <div>
      <header className="px-5 pb-5 pt-[calc(2rem+env(safe-area-inset-top))]">
        <p className="text-[15px] text-muted">{space.name}</p>
        <h1 className="mt-1 font-display text-[40px] font-semibold leading-[1.05] tracking-tight">
          Halo, {firstName(me.full_name)}.
        </h1>
        <div className="relative mt-4 flex items-center gap-3 overflow-hidden rounded-2xl border border-terra/30 bg-gradient-to-br from-cocoa via-cocoa to-terra/50 px-4 py-4">
          <Heart
            aria-hidden
            className="pointer-events-none absolute -right-3 -top-6 h-32 w-32 rotate-12 fill-primary/20 text-transparent"
          />
          <Heart className="relative shrink-0 fill-primary text-primary" size={22} />
          <p className="relative text-[15px] leading-snug">
            {partner ? (
              <>
                Kamu dan <span className="font-semibold">{firstName(partner.full_name)}</span>
                {together !== null ? (
                  <> sudah bersama <span className="font-semibold">{together.toLocaleString('id-ID')} hari</span>.</>
                ) : (
                  <>. Atur tanggal jadian di halaman Profil.</>
                )}
              </>
            ) : (
              'Ruang kalian sudah siap. Tinggal ajak pasanganmu masuk.'
            )}
          </p>
        </div>
      </header>

      {!partner && (
        <section className="card mx-5 mb-5 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium">
            <UserPlus size={16} className="text-terra" />
            Ajak pasanganmu dengan kode ini
          </div>
          <CopyCode code={space.invite_code} />
          <p className="mt-2.5 text-xs text-muted">Pasangan memasukkan kode ini saat pertama kali membuka aplikasi.</p>
          <Link href="/profil#gabung" className="mt-3 inline-block text-sm text-primary underline-offset-4 hover:underline">
            Punya kode dari pasangan? Gabung ke ruangnya
          </Link>
        </section>
      )}

      {error && <ErrorBox message={error} />}
      {loading && <Spinner />}

      {data && (
        <>
          <section className="mb-4 grid grid-cols-3 gap-3 px-5">
            {[
              { n: data.visitedCount, l: 'Kenangan', Icon: Heart },
              { n: data.plannedCount, l: 'Mau didatangi', Icon: MapPin },
              { n: data.photos, l: 'Foto', Icon: Camera },
            ].map(({ n, l, Icon }) => (
              <div key={l} className="card px-3 py-3.5">
                <Icon size={16} className="text-terra" />
                <p className="mt-2 font-display text-2xl font-semibold leading-none">{n}</p>
                <p className="mt-1 text-xs text-muted">{l}</p>
              </div>
            ))}
          </section>

          <section className="mb-7 grid grid-cols-[1.4fr_1fr] items-stretch gap-3 px-5" aria-label="Kalender dan peta kenangan">
            <CalendarTile items={data.calItems} onOpen={() => setCalOpen(true)} />
            <MapTile points={data.points} label={data.lastLabel} onOpen={() => setMapOpen(true)} />
          </section>

          <section className="mb-7 px-5">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="font-display text-xl font-semibold">Terakhir kalian simpan</h2>
              <Link href="/kenangan" className="text-sm text-primary">Lihat semua</Link>
            </div>
            {data.recent.length === 0 ? (
              <p className="card px-4 py-6 text-center text-sm text-muted">
                Belum ada kenangan. Mulai dari hari ini lewat tab Kenangan.
              </p>
            ) : (
              <div className="space-y-3">
                {data.recent.map((m) => (
                  <MemoryCard key={m.id} m={m} url={data.urls[coverPath(m.memory_photos) ?? '']} by={creatorOf(m.created_by)} />
                ))}
              </div>
            )}
          </section>

          {data.planned.length > 0 && (
            <section className="px-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h2 className="font-display text-xl font-semibold">Mau ke mana selanjutnya?</h2>
                <Link href="/spots" className="text-sm text-primary">Semua spots</Link>
              </div>
              <div className="space-y-2.5">
                {data.planned.map((m) => (
                  <Link key={m.id} href={`/memory/${m.id}`} className="card flex items-center gap-3 px-4 py-3.5">
                    <MapPin size={18} className="shrink-0 text-terra" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{m.title}</p>
                      <p className="truncate text-[13px] text-muted">
                        {[m.location_name, m.city].filter(Boolean).join(', ') || `Disimpan ${formatTanggal(m.created_at)}`}
                      </p>
                      <p className="truncate text-[12px] text-muted">Ditambahkan oleh {creatorOf(m.created_by)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <CalendarModal open={calOpen} onClose={() => setCalOpen(false)} items={data.calItems} />
          {mapOpen && <MapFullscreen points={data.points} onClose={() => setMapOpen(false)} />}
        </>
      )}
    </div>
  )
}
