import { useEffect, useState } from 'react'
import { DiffEditor } from '@monaco-editor/react'
import { api } from '../api'
import { languageFor } from './CodeEditor'

const STATUS_ICON = { added: '+', removed: '−', modified: '~' }

/** What changed in a version compared with the previous one: file list + side-by-side diff. */
export default function ChangesModal({ projectId, version, onClose }) {
  const [changes, setChanges] = useState(null)
  const [selected, setSelected] = useState(null)
  const [diff, setDiff] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .versionChanges(projectId, version)
      .then((c) => {
        setChanges(c)
        setSelected(c.files[0]?.path ?? null)
      })
      .catch((e) => setError(e.message))
  }, [projectId, version])

  useEffect(() => {
    if (!selected) return
    setDiff(null)
    api
      .versionDiff(projectId, version, selected)
      .then(setDiff)
      .catch((e) => setError(e.message))
  }, [projectId, version, selected])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const totals = changes?.files.reduce((t, f) => [t[0] + f.additions, t[1] + f.deletions], [0, 0])

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="card changes-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="pane-head">
          <span>
            Changes in <span className="tag">v{version}</span> compared with v{changes?.against ?? version - 1}
            {totals && (
              <span className="muted small">
                {' '}
                · {changes.files.length} files · <span className="add">+{totals[0]}</span>{' '}
                <span className="del">−{totals[1]}</span>
              </span>
            )}
          </span>
          <button className="btn small" onClick={onClose}>
            Close
          </button>
        </div>
        {error && <div className="banner error">{error}</div>}
        <div className="changes-body">
          <div className="changes-list">
            {!changes && !error && <div className="muted pad">Loading…</div>}
            {changes?.files.length === 0 && <div className="muted pad">No file changes.</div>}
            {changes?.files.map((f) => (
              <button
                key={f.path}
                className={`changes-row ${f.status} ${selected === f.path ? 'on' : ''}`}
                onClick={() => setSelected(f.path)}
                title={f.path}
              >
                <span className="changes-status">{STATUS_ICON[f.status]}</span>
                <span className="mono changes-path">{f.path}</span>
                <span className="small">
                  <span className="add">+{f.additions}</span> <span className="del">−{f.deletions}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="changes-diff">
            {selected && diff ? (
              <DiffEditor
                theme="vs-dark"
                original={diff.old}
                modified={diff.new}
                language={languageFor(selected)}
                options={{ readOnly: true, renderSideBySide: true, minimap: { enabled: false }, fontSize: 12.5, automaticLayout: true }}
              />
            ) : (
              selected && <div className="muted pad">Loading diff…</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
