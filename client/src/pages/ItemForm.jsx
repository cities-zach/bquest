import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { apiFetch } from '../lib/supabase'
import { supabase, photoUrl } from '../lib/supabase'

export default function ItemForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [tags, setTags] = useState([])
  const [form, setForm] = useState({
    name: '',
    short_description: '',
    family_history: '',
    after_death_preference: '',
    storage_location: '',
    tag_ids: []
  })
  const [photos, setPhotos] = useState([])
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    apiFetch('/tags').then(setTags).catch(() => setTags([]))
  }, [])

  useEffect(() => {
    if (!isEdit) return
    apiFetch(`/items/${id}`)
      .then((item) => {
        setForm({
          name: item.name || '',
          short_description: item.short_description || '',
          family_history: item.family_history || '',
          after_death_preference: item.after_death_preference || '',
          storage_location: item.storage_location || '',
          tag_ids: (item.item_tags || []).map((t) => t.tag_id)
        })
        setPhotos(item.item_photos || [])
      })
      .catch(() => setError('Item not found'))
      .finally(() => setLoading(false))
  }, [id, isEdit])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleTagToggle = (tagId) => {
    setForm((prev) => ({
      ...prev,
      tag_ids: prev.tag_ids.includes(tagId)
        ? prev.tag_ids.filter((t) => t !== tagId)
        : [...prev.tag_ids, tagId]
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      if (isEdit) {
        await apiFetch(`/items/${id}`, {
          method: 'PUT',
          body: JSON.stringify(form)
        })
        navigate(`/items/${id}`)
      } else {
        const item = await apiFetch('/items', {
          method: 'POST',
          body: JSON.stringify(form)
        })
        navigate(`/items/${item.id}`)
      }
    } catch (err) {
      setError(err.message || 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const uploadPhoto = async (file, isHistorical = false) => {
    const session = (await supabase.auth.getSession()).data?.session
    if (!session?.user?.id || !id) return
    setUploading(true)
    const ext = file.name.split('.').pop() || 'jpg'
    const path = `${session.user.id}/${id}/${crypto.randomUUID()}.${ext}`
    const { error: uploadErr } = await supabase.storage.from('item-photos').upload(path, file, { upsert: false })
    if (uploadErr) {
      setError(uploadErr.message)
      setUploading(false)
      return
    }
    const sortOrder = photos.length
    await apiFetch(`/items/${id}/photos`, {
      method: 'POST',
      body: JSON.stringify({ path, is_historical: isHistorical, sort_order: sortOrder })
    })
    setPhotos((prev) => [...prev, { path, caption: null, is_historical: isHistorical, sort_order: sortOrder }])
    setUploading(false)
  }

  const removePhoto = async (photoId, path) => {
    if (!id) return
    await apiFetch(`/items/${id}/photos/${photoId}`, { method: 'DELETE' })
    setPhotos((prev) => prev.filter((p) => p.id !== photoId))
    const parts = path.split('/')
    if (parts.length >= 3) {
      await supabase.storage.from('item-photos').remove([path])
    }
  }

  if (loading) return <p>Loading…</p>

  return (
    <>
      <h1>{isEdit ? 'Edit item' : 'New item'}</h1>
      <form onSubmit={handleSubmit} className="card" style={{ padding: '1.5rem', marginTop: '1rem' }}>
        <div className="form-group">
          <label htmlFor="name">Item name *</label>
          <input id="name" name="name" value={form.name} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="short_description">Short description</label>
          <textarea id="short_description" name="short_description" value={form.short_description} onChange={handleChange} rows={2} />
        </div>
        <div className="form-group">
          <label htmlFor="family_history">Family history</label>
          <textarea id="family_history" name="family_history" value={form.family_history} onChange={handleChange} placeholder="Why this item matters to the family…" />
        </div>
        <div className="form-group">
          <label htmlFor="after_death_preference">Preference after death</label>
          <textarea id="after_death_preference" name="after_death_preference" value={form.after_death_preference} onChange={handleChange} placeholder="Who should inherit it, or how it should be passed on…" />
        </div>
        <div className="form-group">
          <label htmlFor="storage_location">Where it is stored</label>
          <input id="storage_location" name="storage_location" value={form.storage_location} onChange={handleChange} placeholder="e.g. Living room cabinet, top shelf" />
        </div>

        <div className="form-group">
          <label>Tags (category)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {tags.filter((t) => t.type === 'category').map((t) => (
              <label key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <input type="checkbox" checked={form.tag_ids.includes(t.id)} onChange={() => handleTagToggle(t.id)} />
                <span>{t.name}</span>
              </label>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label>Tags (family member)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {tags.filter((t) => t.type === 'family_member').map((t) => (
              <label key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <input type="checkbox" checked={form.tag_ids.includes(t.id)} onChange={() => handleTagToggle(t.id)} />
                <span>{t.name}</span>
              </label>
            ))}
          </div>
        </div>

        {isEdit && (
          <div className="form-group">
            <label>Photos</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
              {photos.map((p) => (
                <div key={p.id || p.path} style={{ position: 'relative' }}>
                  <img src={photoUrl(p.path)} alt="" style={{ width: 100, height: 100, objectFit: 'cover', borderRadius: 'var(--radius)' }} />
                  {p.is_historical && <span style={{ position: 'absolute', bottom: 4, left: 4, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: '0.7rem', padding: '2px 4px', borderRadius: 4 }}>Historical</span>}
                  <button type="button" className="btn btn-ghost" style={{ position: 'absolute', top: 4, right: 4, padding: '2px 6px', fontSize: '0.75rem' }} onClick={() => p.id && removePhoto(p.id, p.path)}>Remove</button>
                </div>
              ))}
              <label style={{ width: 100, height: 100, border: '2px dashed var(--color-border)', borderRadius: 'var(--radius)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'var(--color-bg)' }}>
                <input type="file" accept="image/*" multiple style={{ display: 'none' }} disabled={uploading} onChange={(e) => { const files = e.target.files; if (files?.length) for (const f of files) uploadPhoto(f, false); e.target.value = ''; }} />
                {uploading ? 'Uploading…' : 'Add photo'}
              </label>
              <label style={{ width: 100, height: 100, border: '2px dashed var(--color-border)', borderRadius: 'var(--radius)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', background: 'var(--color-bg)', fontSize: '0.85rem' }}>
                <input type="file" accept="image/*" style={{ display: 'none' }} disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadPhoto(f, true); e.target.value = ''; }} />
                Historical photo
              </label>
            </div>
          </div>
        )}

        {error && <p className="error-msg">{error}</p>}
        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate(isEdit ? `/items/${id}` : '/')}>Cancel</button>
        </div>
      </form>
    </>
  )
}
