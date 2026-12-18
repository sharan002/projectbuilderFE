import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { api } from '../api'

const LANG = {
  js: 'javascript', jsx: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'typescript', tsx: 'typescript',
  py: 'python', json: 'json', md: 'markdown', html: 'html', css: 'css', scss: 'scss', yml: 'yaml', yaml: 'yaml',
  java: 'java', go: 'go', php: 'php', rb: 'ruby', cs: 'csharp', sql: 'sql', sh: 'shell', xml: 'xml', vue: 'html',
  kt: 'kotlin', conf: 'ini', ini: 'ini', toml: 'ini', env: 'ini',
}

export function languageFor(path) {
  const name = path.split('/').pop().toLowerCase()
  if (name === 'dockerfile' || name.endsWith('.dockerfile')) return 'dockerfile'
  return LANG[name.split('.').pop()] || 'plaintext'
}

export default function CodeEditor({ projectId, path, reloadKey, readOnly, onSaved, onDeleted }) {
  const [original, setOriginal] = useState('')
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const dirty = value !== original
  const saveRef = useRef(null)

  useEffect(() => {
    if (!path) return
    let cancelled = false
    setLoading(true)
    setError('')
    api
      .readFile(projectId, path)
      .then((f) => {
        if (cancelled) return
        setOriginal(f.content)
        setValue(f.content)
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [projectId, path, reloadKey])

  const save = async () => {
    try {
      await api.writeFile(projectId, path, value)
      setOriginal(value)
      onSaved?.()
    } catch (e) {
      setError(e.message)
    }
  }

  saveRef.current = () => dirty && !readOnly && save()

  const remove = async () => {
    if (!window.confirm(`Delete ${path}?`)) return
    try {
      await api.deleteFile(projectId, path)
      onDeleted?.()
    } catch (e) {
      setError(e.message)
    }
  }

  if (!path) {
    return (
      <div className="editor empty">
        <div className="muted">Select a file to view or edit it.</div>
      </div>
    )
  }

  return (
    <div className="editor">
      <div className="pane-head">
        <span className="mono">
          {path}
          {dirty ? ' ●' : ''}
        </span>
        <span className="editor-actions">
          {readOnly && <span className="muted small">read-only while a build is running</span>}
          {!readOnly && (
            <>
              <button className="link small danger" onClick={remove}>
                Delete
              </button>
              <button className="btn small primary" disabled={!dirty} onClick={save}>
                Save
              </button>
            </>
          )}
        </span>
      </div>
      {error && <div className="banner error">{error}</div>}
      <div className="editor-body">
        {loading ? (
          <div className="muted pad">Loading…</div>
        ) : (
          <Editor
            theme="vs"
            path={path}
            language={languageFor(path)}
            value={value}
            onChange={(v) => setValue(v ?? '')}
            onMount={(editor, monaco) => {
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => saveRef.current?.())
            }}
            options={{
              readOnly,
              minimap: { enabled: false },
              fontSize: 13,
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              automaticLayout: true,
            }}
          />
        )}
      </div>
    </div>
  )
}
