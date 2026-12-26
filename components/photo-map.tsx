'use client'

import { useEffect, useMemo, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export interface MapPoint {
  id: string
  lat: number
  lng: number
  title: string
  place: string
  photoUrl?: string
  date: string | null
}

export interface MapGroup {
  key: string
  lat: number
  lng: number
  items: MapPoint[]
}

/** Titik yang berdekatan (±100 m) digabung jadi satu pin dengan angka jumlahnya. */
export function groupPoints(points: MapPoint[]): MapGroup[] {
  const map = new Map<string, MapGroup>()
  for (const p of points) {
    const key = `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`
    const g = map.get(key)
    if (g) g.items.push(p)
    else map.set(key, { key, lat: p.lat, lng: p.lng, items: [p] })
  }
  return Array.from(map.values())
}

function markerEl(g: MapGroup) {
  const wrap = document.createElement('div')
  wrap.className = 'kmarker'
  const ph = document.createElement('div')
  ph.className = 'kmarker-photo'
  const url = g.items.find((i) => i.photoUrl)?.photoUrl
  if (url) {
    const img = document.createElement('img')
    img.src = url
    img.alt = ''
    img.draggable = false
    ph.appendChild(img)
  } else {
    ph.classList.add('kmarker-empty')
    ph.textContent = '\u2665'
  }
  wrap.appendChild(ph)
  if (g.items.length > 1) {
    const c = document.createElement('span')
    c.className = 'kmarker-count'
    c.textContent = String(g.items.length)
    wrap.appendChild(c)
  }
  return wrap
}

export default function PhotoMap({
  points,
  interactive = false,
  focus,
  onSelect,
}: {
  points: MapPoint[]
  interactive?: boolean
  focus?: { lat: number; lng: number } | null
  onSelect?: (g: MapGroup) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const selectRef = useRef(onSelect)
  selectRef.current = onSelect

  const sig = useMemo(
    () =>
      points.map((p) => `${p.id}:${p.lat}:${p.lng}:${p.photoUrl ?? ''}`).join('|') +
      (focus ? `@${focus.lat},${focus.lng}` : ''),
    [points, focus]
  )

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const map = L.map(el, {
      zoomControl: false,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
      attributionControl: true,
      zoomSnap: 0.5,
    })
    map.attributionControl.setPrefix(false)
    // Ubin OpenStreetMap (tanpa API key). Dibuat gelap lewat CSS pada .leaflet-tile-pane.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map)
    if (interactive) L.control.zoom({ position: 'bottomright' }).addTo(map)

    const groups = groupPoints(points)
    const size = interactive ? 56 : 34
    const bounds = L.latLngBounds([])

    groups.forEach((g, idx) => {
      const icon = L.divIcon({
        html: markerEl(g),
        className: 'kmarker-wrap',
        iconSize: [size, size + 8],
        iconAnchor: [size / 2, size + 8],
      })
      const marker = L.marker([g.lat, g.lng], {
        icon,
        keyboard: false,
        interactive,
        zIndexOffset: (groups.length - idx) * 10,
      }).addTo(map)
      if (interactive) marker.on('click', () => selectRef.current?.(g))
      bounds.extend([g.lat, g.lng])
    })

    if (interactive) {
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [70, 70], maxZoom: 15 })
      else map.setView([-2.5, 118], 5)
    } else {
      const f = focus ?? groups[0]
      if (f) map.setView([f.lat, f.lng], 12)
      else map.setView([-2.5, 118], 4)
    }

    return () => {
      map.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, interactive])

  return <div ref={ref} className="h-full w-full" />
}
