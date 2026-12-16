import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useCanDownload } from '../counsellor/me.js'

export default function VersionsMenu({ projectId, refreshKey, disabled, onRestored, onViewChanges }) {
  const canDownload = useCanDownload()
  const [open, setOpen] = useState(false)
  const [versions, setVersions] = useState([])
  const ref = useRef(null)

  useEffect(() => {
    if (open) api.versions(projectId).then(setVersions).catch(() => {})
  }, [open, projectId, refreshKey])

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const restore = async (v) => {
    if (!window.confirm(`Replace the current files with version ${v}? (A new version is created; nothing is lost.)`)) return
    try {
      await api.restoreVersion(projectId, v)
      setOpen(false)
      onRestored?.()
    } catch (e) {
      alert(e.message)
    }
  }

  return (
    <div className="menu" ref={ref}>
      <button className="btn" onClick={() => setOpen(!open)}>
        Versions ▾
      </button>
      {open && (
        <div className="menu-pop">
          {versions.length === 0 && <div className="muted small pad">No versions yet.</div>}
          {versions.map((v) => (
            <div key={v.version} className="version-row">
              <div>
                <div>
                  <span className="tag">v{v.version}</span>{' '}
                  <span className="muted small">{new Date(v.created_at).toLocaleString()}</span>
                </div>
                <div className="small version-summary">{(v.summary || '').replace(/[#*`]/g, '').slice(0, 140)}</div>
              </div>
              <div className="version-actions">
                {canDownload && (
                  <a className="link small" href={api.versionDownloadUrl(projectId, v.version)}>
                    ZIP
                  </a>
                )}
                {v.version > 1 && (
                  <button
                    className="link small"
                    onClick={() => {
                      setOpen(false)
                      onViewChanges?.(v.version)
                    }}
                  >
                    Changes
                  </button>
                )}
                <button className="link small" disabled={disabled} onClick={() => restore(v.version)}>
                  Restore
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
