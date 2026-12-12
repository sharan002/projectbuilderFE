import { useState } from 'react'
import Icon from './Icons.jsx'

export const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((b || 0) / 1024))} KB`)
export const fmtDate = (t) =>
  t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''

/** A link that downloads through the API (the session cookie authorises it). */
export function DownloadLink({ href, label = 'Download', primary, title }) {
  return (
    <a className={`btn sm${primary ? ' primary' : ''}`} href={href} title={title} download>
      <Icon name="download" size={16} />{label}
    </a>
  )
}

/** Opens a file picker and hands the file to `onPick` (which uploads it). Shows errors inline. */
export function UploadButton({ accept, onPick, has, primary = !has, label, disabled }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pick = async (e) => {
    const f = e.target.files[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    setErr('')
    try {
      await onPick(f)
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <span className="upload-wrap">
      <label className={`btn sm${primary ? ' primary' : ''}${disabled || busy ? ' is-disabled' : ''}`}>
        <Icon name="upload" size={16} />{busy ? 'Uploading…' : label || (has ? 'Replace' : 'Upload')}
        <input type="file" accept={accept} hidden disabled={busy || disabled} onChange={pick} />
      </label>
      {err && <span className="upload-err" role="alert">{err}</span>}
    </span>
  )
}

/** Runs an async action with a busy flag and an error message. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (fn) => {
    setBusy(true)
    setError('')
    try {
      return await fn()
    } catch (x) {
      setError(x.message)
      return undefined
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, setError, run }
}
