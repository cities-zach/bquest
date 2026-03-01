import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { apiFetch } from '../lib/supabase'
import { photoUrl } from '../lib/supabase'

function useTags() {
  const [tags, setTags] = useState([])
  useEffect(() => {
    apiFetch('/tags').then(setTags).catch(() => setTags([]))
  }, [])
  return tags
}

export default function Inventory() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const tags = useTags()

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (tagFilter) params.set('tag', tagFilter)
    apiFetch('/items?' + params.toString())
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [q, tagFilter])

  const getTags = (item) => {
    const it = item.item_tags || []
    return it.map((t) => t.tags).filter(Boolean)
  }
  const firstPhoto = (item) => {
    const photos = (item.item_photos || []).sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
    return photos[0]
  }

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1>Inventory</h1>
        <Link to="/items/new" className="btn btn-primary">Add item</Link>
      </div>

      <div className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <input
            type="search"
            placeholder="Search by name or description…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ flex: '1', minWidth: 200, padding: '0.5rem 0.75rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)' }}
          />
          <select
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            style={{ padding: '0.5rem 0.75rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius)', minWidth: 160 }}
          >
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t.id} value={t.id}>{t.name} ({t.type === 'family_member' ? 'family' : 'category'})</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--color-text-muted)' }}>Loading…</p>
      ) : items.length === 0 ? (
        <div className="card" style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
          <p>No items yet. <Link to="/items/new">Add your first item</Link> to start cataloguing.</p>
        </div>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '1rem' }}>
          {items.map((item) => {
            const photo = firstPhoto(item)
            const itemTags = getTags(item)
            return (
              <li key={item.id}>
                <Link to={`/items/${item.id}`} style={{ display: 'flex', gap: '1rem', padding: '1rem', background: 'var(--color-surface)', borderRadius: 'var(--radius)', border: '1px solid var(--color-border)', color: 'inherit', textDecoration: 'none', alignItems: 'center' }}>
                  <div style={{ width: 80, height: 80, borderRadius: 'var(--radius)', overflow: 'hidden', background: 'var(--color-bg)', flexShrink: 0 }}>
                    {photo?.path ? (
                      <img src={photoUrl(photo.path)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>No photo</div>
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong>{item.name}</strong>
                    <span style={{ marginLeft: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>{item.item_id}</span>
                    {item.short_description && (
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.short_description}
                      </p>
                    )}
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                      {itemTags.map((t) => (
                        <span key={t.id} className={`tag-pill ${t.type === 'family_member' ? 'family' : ''}`}>{t.name}</span>
                      ))}
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
