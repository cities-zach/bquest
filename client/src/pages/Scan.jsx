import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Html5Qrcode } from 'html5-qrcode'

const APP_ORIGIN = import.meta.env.VITE_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '')

function parseItemPathFromUrl(text) {
  try {
    const url = new URL(text)
    const match = url.pathname.match(/^\/items\/([a-f0-9-]+)$/i)
    if (match) return match[1]
    return null
  } catch {
    if (text.match(/^\/items\/[a-f0-9-]+$/i)) {
      return text.replace(/^\/items\//i, '')
    }
    return null
  }
}

export default function Scan() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [status, setStatus] = useState('idle') // idle | scanning | found
  const scannerRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    let html5Qr = null
    const container = containerRef.current
    if (!container) return

    const start = async () => {
      try {
        setError('')
        setStatus('scanning')
        html5Qr = new Html5Qrcode('qr-reader')
        await html5Qr.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: (w, h) => Math.min(240, w, h) },
          (decodedText) => {
            const itemId = parseItemPathFromUrl(decodedText)
            if (itemId) {
              html5Qr?.stop().catch(() => {})
              setStatus('found')
              navigate(`/items/${itemId}`, { replace: true })
            }
          },
          () => {}
        )
      } catch (e) {
        setError(e?.message || 'Could not start camera. Use HTTPS or localhost and allow camera access.')
        setStatus('idle')
      }
    }

    start()
    return () => {
      if (html5Qr?.isScanning) {
        html5Qr.stop().catch(() => {})
      }
    }
  }, [navigate])

  return (
    <>
      <h1>Scan item</h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: '1rem' }}>
        Point your camera at a Bquest item label (QR code) to open its profile.
      </p>
      {error && (
        <div className="card" style={{ padding: '1rem', marginBottom: '1rem', background: 'rgba(181,60,56,0.08)', borderColor: 'var(--color-error)' }}>
          <p className="error-msg" style={{ margin: 0 }}>{error}</p>
        </div>
      )}
      <div
        ref={containerRef}
        id="qr-reader"
        style={{
          maxWidth: 320,
          margin: '0 auto',
          borderRadius: 'var(--radius)',
          overflow: 'hidden',
          border: '1px solid var(--color-border)'
        }}
      />
      {status === 'scanning' && (
        <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', marginTop: '1rem', fontSize: '0.9rem' }}>
          Scanning…
        </p>
      )}
    </>
  )
}
