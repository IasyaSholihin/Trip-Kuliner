'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { LatLng } from '@/lib/geo'

/** Peta untuk menaruh pin: ketuk peta atau geser pin. */
export default function PickerMap({
  center,
  value,
  onChange,
}: {
  center: LatLng
  value: LatLng | null
  onChange: (p: LatLng) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const fromMap = useRef(false)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  function ensureMarker(p: LatLng) {
    const map = mapRef.current
    if (!map) return
    if (markerRef.current) {
      markerRef.current.setLatLng([p.lat, p.lng])
      return
    }
    const el = document.createElement('div')
    el.className = 'kpin'
    const icon = L.divIcon({ html: el, className: 'kpin-wrap', iconSize: [30, 40], iconAnchor: [15, 40] })
    const m = L.marker([p.lat, p.lng], { icon, draggable: true }).addTo(map)
    m.on('dragend', () => {
      const ll = m.getLatLng()
      fromMap.current = true
      onChangeRef.current({ lat: ll.lat, lng: ll.lng })
    })
    markerRef.current = m
  }

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const map = L.map(el, { zoomControl: false, zoomSnap: 0.5 }).setView([center.lat, center.lng], value ? 16 : 14)
    map.attributionControl.setPrefix(false)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map)
    L.control.zoom({ position: 'bottomright' }).addTo(map)
    mapRef.current = map
    if (value) ensureMarker(value)
    map.on('click', (e: L.LeafletMouseEvent) => {
      const p = { lat: e.latlng.lat, lng: e.latlng.lng }
      ensureMarker(p)
      fromMap.current = true
      onChangeRef.current(p)
    })
    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Titik berubah dari luar (hasil pencarian / tautan yang ditempel): pindahkan pin dan peta.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !value) return
    if (fromMap.current) {
      fromMap.current = false
      return
    }
    ensureMarker(value)
    map.setView([value.lat, value.lng], Math.max(map.getZoom(), 16))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.lat, value?.lng])

  return <div ref={ref} className="h-full w-full" />
}
