import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')

// In development we use Vite proxy (/api). In production set VITE_API_URL to your Render API URL.
const API_BASE = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/$/, '') + '/api'
  : '/api'

/** Base URL for API requests (including QR download). */
export function getApiBase() {
  return API_BASE
}

export async function apiFetch(path, options = {}) {
  const session = (await supabase.auth.getSession()).data?.session
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`
  }
  const url = path.startsWith('http') ? path : API_BASE + path
  const res = await fetch(url, { ...options, headers })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || res.statusText)
  }
  if (res.status === 204) return null
  return res.json()
}

export function photoUrl(path) {
  if (!path) return null
  const base = supabaseUrl?.replace(/\/$/, '') || ''
  const bucket = 'item-photos'
  return `${base}/storage/v1/object/public/${bucket}/${path}`
}
