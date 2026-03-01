import React, { useState, useEffect } from 'react'
import { apiFetch } from '../lib/supabase'

export default function Tags() {
  const [tags, setTags] = useState([])
  const [loading, setLoading] = useState(true)
  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState('category')
  const [error, setError] = useState('')

  const load = () => apiFetch('/tags').then(setTags).catch(() => setTags([])).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const addTag = async (e) => {
    e.preventDefault()
    const name = newName.trim()
    if (!name) return
    setError('')
    try {
      await apiFetch('/tags', { method: 'POST', body: JSON.stringify({ name, type: newType }) })
      setNewName('')
      load()
    } catch (err) {
      setError(err.message || 'Failed to add tag')
    }
  }

  const deleteTag = async (id) => {
    try {
      await apiFetch(`/tags/${id}`, { method: 'DELETE' })
      load()
    } catch (err) {
      setError(err.message || 'Failed to delete')
    }
  }

  return (
    <>
      <h1>Tags</h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
        Create category tags (e.g. furniture, china) and family member tags (e.g. Grandma Russell) to organise your items.
      </p>

      <div className="card" style={{ padding: '1rem', marginBottom: '1rem' }}>
        <form onSubmit={addTag} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="newTagName">New tag</label>
            <input id="newTagName" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. China" />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="newTagType">Type</label>
            <select id="newTagType" value={newType} onChange={(e) => setNewType(e.target.value)}>
              <option value="category">Category</option>
              <option value="family_member">Family member</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">Add</button>
        </form>
        {error && <p className="error-msg" style={{ marginTop: '0.5rem' }}>{error}</p>}
      </div>

      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="card" style={{ padding: '1rem' }}>
          <h3 style={{ marginBottom: '0.75rem' }}>Your tags</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {tags.map((t) => (
              <span key={t.id} className={`tag-pill ${t.type === 'family_member' ? 'family' : ''}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                {t.name} <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>({t.type === 'family_member' ? 'family' : 'category'})</span>
                <button type="button" onClick={() => deleteTag(t.id)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--color-text-muted)', fontSize: '1rem', lineHeight: 1 }} aria-label="Delete">×</button>
              </span>
            ))}
            {tags.length === 0 && <span style={{ color: 'var(--color-text-muted)' }}>No tags yet. Add one above.</span>}
          </div>
        </div>
      )}
    </>
  )
}
