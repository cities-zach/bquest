import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { apiFetch, photoUrl, getApiBase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export default function ItemDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { session } = useAuth()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [qrLoading, setQrLoading] = useState(false)

  useEffect(() => {
    apiFetch(`/items/${id}`)
      .then(setItem)
      .catch(() => setItem(null))
      .finally(() => setLoading(false))
  }, [id])

  const downloadQr = async () => {
    if (!session?.access_token) return
    setQrLoading(true)
    try {
      const res = await fetch(`${getApiBase()}/items/${id}/qr`, {
        headers: { Authorization: `Bearer ${session.access_token}` }
      })
      if (!res.ok) throw new Error('Failed to generate QR')
      const blob = await res.blob()
      const name = res.headers.get('Content-Disposition')?.match(/filename="(.+)"/)?.[1] || `bquest-${item?.item_id || id}.png`
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = name
      a.click()
      URL.revokeObjectURL(a.href)
    } catch (e) {
      console.error(e)
    } finally {
      setQrLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this item? This cannot be undone.')) return
    try {
      await apiFetch(`/items/${id}`, { method: 'DELETE' })
      navigate('/')
    } catch (e) {
      console.error(e)
    }
  }

  if (loading) return <p>Loading…</p>
  if (!item) return <p>Item not found. <Link to="/">Back to inventory</Link></p>

  const tags = (item.item_tags || []).map((t) => t.tags).filter(Boolean)
  const photos = (item.item_photos || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>{item.name}</h1>
          <p style={{ color: 'var(--color-text-muted)', margin: 0 }}>ID: {item.item_id}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={downloadQr} disabled={qrLoading}>
            {qrLoading ? 'Preparing…' : 'Download QR label'}
          </button>
          <Link to={`/items/${id}/edit`} className="btn btn-secondary">Edit</Link>
          <button type="button" className="btn btn-ghost" onClick={handleDelete} style={{ color: 'var(--color-error)' }}>Delete</button>
        </div>
      </div>

      <div className="card" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
        {tags.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            {tags.map((t) => (
              <span key={t.id} className={`tag-pill ${t.type === 'family_member' ? 'family' : ''}`} style={{ marginRight: '0.5rem' }}>{t.name}</span>
            ))}
          </div>
        )}

        {item.short_description && (
          <section style={{ marginBottom: '1rem' }}>
            <h3>Description</h3>
            <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{item.short_description}</p>
          </section>
        )}

        {item.family_history && (
          <section style={{ marginBottom: '1rem' }}>
            <h3>Family history</h3>
            <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{item.family_history}</p>
          </section>
        )}

        {item.after_death_preference && (
          <section style={{ marginBottom: '1rem' }}>
            <h3>After death</h3>
            <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{item.after_death_preference}</p>
          </section>
        )}

        {item.storage_location && (
          <section style={{ marginBottom: '1rem' }}>
            <h3>Storage</h3>
            <p style={{ margin: 0 }}>{item.storage_location}</p>
          </section>
        )}

        {photos.length > 0 && (
          <section>
            <h3>Photos</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginTop: '0.5rem' }}>
              {photos.map((p) => (
                <figure key={p.id} style={{ margin: 0 }}>
                  <img src={photoUrl(p.path)} alt={p.caption || ''} style={{ maxWidth: 280, maxHeight: 280, objectFit: 'cover', borderRadius: 'var(--radius)' }} />
                  {(p.caption || p.is_historical) && (
                    <figcaption style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                      {p.is_historical && 'Historical. '}{p.caption}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}
