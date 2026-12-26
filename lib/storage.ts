import type { SupabaseClient } from '@supabase/supabase-js'
import type { PhotoLite } from '@/lib/types'

const cache = new Map<string, { url: string; exp: number }>()

/** Bucket privat -> buat signed URL (berlaku 1 jam, di-cache di memori). */
export async function signUrls(sb: SupabaseClient, paths: string[]): Promise<Record<string, string>> {
  const now = Date.now()
  const out: Record<string, string> = {}
  const missing: string[] = []
  for (const p of Array.from(new Set(paths))) {
    const hit = cache.get(p)
    if (hit && hit.exp > now + 300000) out[p] = hit.url
    else missing.push(p)
  }
  if (missing.length) {
    const { data } = await sb.storage.from('memories').createSignedUrls(missing, 3600)
    for (const item of data ?? []) {
      if (item.signedUrl && item.path) {
        cache.set(item.path, { url: item.signedUrl, exp: now + 3600000 })
        out[item.path] = item.signedUrl
      }
    }
  }
  return out
}

export function coverPath(photos: PhotoLite[] | null | undefined): string | undefined {
  if (!photos || photos.length === 0) return undefined
  return [...photos].sort((a, b) => a.created_at.localeCompare(b.created_at))[0].storage_path
}
