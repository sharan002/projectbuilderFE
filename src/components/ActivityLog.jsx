import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { subscribeRun } from '../api'

const TOOL_ICON = {
  write_file: '✎',
  edit_file: '✎',
  read_file: '◉',
  delete_file: '✕',
  list_files: '☰',
  check_project: '✓',
  finish: '⚑',
}

function toolLabel(ev) {
  const d = ev.data
  switch (d.name) {
    case 'write_file':
      return `${d.detail === 'created' ? 'Created' : 'Updated'} ${d.path || ''}`
    case 'edit_file':
      return `Edited ${d.path || ''}`
    case 'read_file':
      return `Read ${d.path || ''}`
    case 'delete_file':
      return `Deleted ${d.path || ''}`
    case 'list_files':
      return `Listed files${d.detail ? ` (${d.detail})` : ''}`
    case 'check_project':
      return `Ran project checks`
    case 'finish':
      return d.ok ? 'Finished' : 'Tried to finish — checks failed, fixing'
    default:
      return d.name
  }
}

/** Collapse consecutive text/thinking chunks into single entries. */
function merge(events) {
  const out = []
  for (const ev of events) {
    const prev = out[out.length - 1]
    if ((ev.kind === 'text' || ev.kind === 'thinking') && prev && prev.kind === ev.kind) {
      prev.data = { text: prev.data.text + ev.data.text }
    } else if (ev.kind !== 'usage' && ev.kind !== 'file') {
      out.push({ ...ev, data: { ...ev.data } })
    }
  }
  return out
}

export default function ActivityLog({ runId, live, onEvent, defaultOpen }) {
  const [open, setOpen] = useState(!!defaultOpen || !!live)
  const [events, setEvents] = useState([])
  const [usage, setUsage] = useState(null)
  const [finished, setFinished] = useState(!live)
  const bottomRef = useRef(null)
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent

  useEffect(() => {
    if (!open) return
    setEvents([])
    const unsub = subscribeRun(
      runId,
      (ev) => {
        if (ev.kind === 'usage') setUsage(ev.data)
        setEvents((list) => [...list, ev])
        onEventRef.current?.(ev)
      },
      () => setFinished(true),
    )
    return unsub
  }, [runId, open])

  useEffect(() => {
    if (live) bottomRef.current?.scrollIntoView({ block: 'nearest' })
  }, [events.length, live])

  if (!open) {
    return (
      <button className="link small activity-toggle" onClick={() => setOpen(true)}>
        ▸ Show AI activity
      </button>
    )
  }

  const merged = merge(events)
  const last = merged[merged.length - 1]
  const filesTouched = new Set(events.filter((e) => e.kind === 'file').map((e) => e.data.path)).size

  return (
    <div className={`activity ${live && !finished ? 'live' : ''}`}>
      <div className="activity-head">
        <button className="link small" onClick={() => setOpen(false)}>
          ▾ AI activity
        </button>
        <span className="muted small">
          {filesTouched ? `${filesTouched} files changed` : ''}
          {usage
            ? ` · ${(usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens).toLocaleString()} in / ${usage.output_tokens.toLocaleString()} out tokens · turn ${usage.turn}`
            : ''}
        </span>
      </div>
      <div className="activity-body">
        {merged.map((ev) => {
          const d = ev.data
          if (ev.kind === 'text')
            return (
              <div key={ev.seq} className="ev-text md">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{d.text}</ReactMarkdown>
              </div>
            )
          if (ev.kind === 'thinking')
            return (
              <details key={ev.seq} className="ev-thinking">
                <summary>Thinking</summary>
                <div>{d.text}</div>
              </details>
            )
          if (ev.kind === 'writing')
            return ev === last && live && !finished ? (
              <div key={ev.seq} className="ev-line pending">
                <span className="spinner" /> Writing {d.path}…
              </div>
            ) : null
          if (ev.kind === 'tool')
            return (
              <div key={ev.seq} className={`ev-line ${d.ok ? '' : 'bad'}`} title={d.error || ''}>
                <span className="ev-icon">{TOOL_ICON[d.name] || '•'}</span>
                <span className="mono">{toolLabel(ev)}</span>
                {!d.ok && d.name !== 'finish' && <span className="ev-err"> — {(d.error || '').split('\n')[0]}</span>}
              </div>
            )
          if (ev.kind === 'check')
            return (
              <details key={ev.seq} className={`ev-check ${d.ok ? 'ok' : 'bad'}`}>
                <summary>
                  {d.ok ? '✔' : '✖'} {d.final ? 'Final check' : 'Check'}: {d.errors} error(s), {d.warnings} warning(s)
                </summary>
                <pre>{d.report}</pre>
              </details>
            )
          if (ev.kind === 'status')
            return (
              <div key={ev.seq} className="ev-line muted">
                {d.text}
              </div>
            )
          if (ev.kind === 'done')
            return (
              <div key={ev.seq} className={`ev-line done ${d.status}`}>
                {d.status === 'succeeded' ? `✔ Completed — version ${d.version}` : `■ ${d.status}: ${d.error || ''}`}
              </div>
            )
          return null
        })}
        {live && !finished && last?.kind !== 'writing' && (
          <div className="ev-line pending">
            <span className="spinner" /> Working…
          </div>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
