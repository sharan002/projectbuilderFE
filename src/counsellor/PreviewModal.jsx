import { useEffect, useState } from 'react'
import { counsellor } from '../api.js'
import { fmtDate, fmtSize } from '../lib/files.jsx'
import Icon from '../lib/Icons.jsx'

/** Shows a review file's contents (slides, report outline, project files) without downloading it. */
export default function PreviewModal({ teamId, stageKey, slot, label, onClose, historyN }) {
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    const load = historyN ? counsellor.historyPreview(teamId, historyN, slot) : counsellor.preview(teamId, stageKey, slot)
    load.then(setData).catch((e) => setErr(e.message))
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [teamId, stageKey, slot, onClose, historyN])

  return (
    <div className="pv-backdrop" onClick={onClose}>
      <div className="pv" role="dialog" aria-modal="true" aria-label={`Preview: ${label}`} onClick={(e) => e.stopPropagation()}>
        <div className="pv-head">
          <div>
            <b>{label}</b>
            {data && <small className="muted block">{data.name} · {fmtSize(data.size)}{data.at ? ` · ${fmtDate(data.at)}` : ''}</small>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close preview"><Icon name="x" /></button>
        </div>
        <div className="pv-body">
          {err && <div className="error">{err}</div>}
          {!data && !err && <p className="muted">Loading the preview…</p>}
          {data?.kind === 'ppt' && <Slides data={data} />}
          {data?.kind === 'report' && <Report data={data} />}
          {data?.kind === 'zip' && <Zip data={data} />}
          {data?.kind === 'none' && <p className="muted">{data.message}</p>}
        </div>
      </div>
    </div>
  )
}

function Table({ rows }) {
  return (
    <table className="pv-table"><tbody>
      {rows.map((r, i) => <tr key={i}>{r.map((c, j) => (i === 0 ? <th key={j}>{c}</th> : <td key={j}>{c}</td>))}</tr>)}
    </tbody></table>
  )
}

function Slides({ data }) {
  return (
    <>
      <p className="muted">{data.slide_count} slides{data.slides.length < data.slide_count ? ` (first ${data.slides.length} shown)` : ''}</p>
      {data.slides.map((s) => (
        <section key={s.n} className="pv-slide">
          <h4><span className="pv-n">{s.n}</span>{s.title || <em className="muted">No title</em>}</h4>
          {s.lines.length > 0 && <ul>{s.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>}
          {s.tables.map((t, i) => <Table key={i} rows={t} />)}
          {s.notes && <p className="pv-notes"><b>Speaker notes:</b> {s.notes}</p>}
        </section>
      ))}
    </>
  )
}

function Report({ data }) {
  return (
    <>
      <p className="muted">About {data.words.toLocaleString()} words</p>
      {data.blocks.map((b, i) => b.type === 'heading'
        ? <h4 key={i} className={`pv-h${Math.min(b.level, 3)}`}>{b.text}</h4>
        : b.type === 'table' ? <Table key={i} rows={b.rows} />
          : <p key={i} className="pv-para">{b.text}</p>)}
    </>
  )
}

function Zip({ data }) {
  return (
    <>
      <p className="muted">{data.file_count} files · {fmtSize(data.total_size)}</p>
      <ul className="pv-files">{data.files.map((f) => <li key={f.path}><span>{f.path}</span><small>{fmtSize(f.size)}</small></li>)}</ul>
      {data.readme && <><h4>README.md</h4><pre className="pv-readme">{data.readme}</pre></>}
    </>
  )
}
