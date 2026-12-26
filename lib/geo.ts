export interface LatLng {
  lat: number
  lng: number
}

const cache = new Map<string, LatLng | null>()

/** Cari koordinat lewat OpenStreetMap Nominatim (gratis, tanpa API key). */
export async function geocode(query: string): Promise<LatLng | null> {
  const q = query.trim()
  if (!q) return null
  const key = q.toLowerCase()
  if (cache.has(key)) return cache.get(key) ?? null

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 7000)
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=id&q=${encodeURIComponent(q)}`,
      { signal: ctrl.signal, headers: { Accept: 'application/json' } }
    )
    if (!res.ok) return null
    const arr = (await res.json()) as { lat: string; lon: string }[]
    const r = arr[0]
    const out = r ? { lat: parseFloat(r.lat), lng: parseFloat(r.lon) } : null
    cache.set(key, out)
    return out
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** Coba "nama tempat, kota" dulu; kalau tidak ketemu, pakai kota saja. */
export async function geocodePlace(place?: string | null, city?: string | null): Promise<LatLng | null> {
  const p = place?.trim()
  const c = city?.trim()
  if (p && c) {
    const exact = await geocode(`${p}, ${c}`)
    if (exact) return exact
  }
  if (c) return geocode(c)
  if (p) return geocode(p)
  return null
}
