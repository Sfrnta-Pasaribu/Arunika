const BASE = import.meta.env.VITE_API_URL || '/api'
const TOKEN_KEY = 'arunika_token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* penyimpanan browser tidak tersedia */
  }
}

/**
 * Pembungkus fetch untuk API Laravel.
 * Melempar Error dengan properti `status` dan `errors` (validasi Laravel).
 */
export async function api(path, { method = 'GET', body, params } = {}) {
  let url = `${BASE}${path}`
  if (params) {
    const qs = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v)
    })
    const s = qs.toString()
    if (s) url += `?${s}`
  }

  const headers = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Object.assign(new Error('Tidak dapat terhubung ke server. Periksa koneksi atau pastikan backend berjalan.'), { status: 0 })
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    /* respons kosong */
  }

  if (!res.ok) {
    const firstError = data?.errors ? Object.values(data.errors)[0]?.[0] : null
    const err = new Error(firstError || data?.message || `Terjadi kesalahan (${res.status}).`)
    err.status = res.status
    err.errors = data?.errors || {}
    err.data = data
    if (res.status === 401 && token) window.dispatchEvent(new Event('arunika:unauthorized'))
    throw err
  }

  return data
}
