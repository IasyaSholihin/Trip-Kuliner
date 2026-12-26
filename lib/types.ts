export const CATEGORIES = ['Kuliner', 'Perjalanan', 'Ide kencan', 'Hiburan', 'Lainnya'] as const
export type Category = (typeof CATEGORIES)[number]
export type Visibility = 'pribadi' | 'bersama'
export type ShareWith = 'pasangan' | 'teman' | 'semua'

export interface Profile {
  id: string
  full_name: string
  avatar_url: string | null
}

export interface Space {
  id: string
  name: string
  invite_code: string
  anniversary: string | null
}

export interface ListRow {
  id: string
  space_id: string
  name: string
  description: string | null
  category: Category
  visibility: Visibility
  share_with: ShareWith
  created_by: string
  created_at: string
}

export type ListWithMemories = ListRow & { memories: { id: string; visited: boolean }[] }

export interface Memory {
  id: string
  space_id: string
  list_id: string | null
  title: string
  location_name: string | null
  city: string | null
  story: string | null
  about: string | null
  category: Category
  visibility: Visibility
  visited: boolean
  memory_date: string | null
  lat?: number | null
  lng?: number | null
  created_by: string
  created_at: string
}

export interface Photo {
  id: string
  memory_id: string
  space_id: string
  storage_path: string
  created_by: string
  created_at: string
}

export type PhotoLite = Pick<Photo, 'id' | 'storage_path' | 'created_at'>

export type MemoryWithPhotos = Memory & {
  memory_photos: PhotoLite[]
  lists?: { name: string } | null
}
