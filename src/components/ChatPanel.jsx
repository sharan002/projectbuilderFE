import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { api } from '../api'
import ActivityLog from './ActivityLog'

const SUGGESTIONS = [
  'Add an admin dashboard with charts',
  'Change the colour theme to dark blue',
  'Add export to PDF/Excel for reports',
  'Add form validation and better error messages',
]

export default function ChatPanel({ project, messages, runsById, activeRunId, onSend, onCancel, onRetry, onLiveEvent }) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef(null)
  const busy = !!activeRunId

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages.length])

  const send = async (e) => {
    e?.preventDefault()
    if (!text.trim() || busy) return
    setSending(true)
    setError('')
    try {
      await onSend(text.trim())
      setText('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSending(false)
    }
  }

  const lastMsg = messages[messages.length - 1]

  return (
    <section className="chat">
      <div className="chat-list" ref={listRef}>
        <div className="msg system">
          <div className="msg-label">Project brief</div>
          <div className="md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{project.description}</ReactMarkdown>
          </div>
          {project.extra_requirements && (
            <div className="muted small">Extra: {project.extra_requirements}</div>
          )}
        </div>

        {messages.map((m) => {
          const run = m.run_id ? runsById[m.run_id] : null
          if (m.role === 'user')
            return (
              <div key={m.id}>
                <div className="msg user">
                  <div className="msg-label">{m.kind === 'build' ? 'Build request' : 'Change request'}</div>
                  <div className="pre-wrap">{m.content}</div>
                </div>
                {m.run_id && (
                  <ActivityLog
                    runId={m.run_id}
                    live={m.run_id === activeRunId}
                    onEvent={m.run_id === activeRunId ? onLiveEvent : undefined}
                  />
                )}
              </div>
            )
          if (m.role === 'assistant')
            return (
              <div key={m.id} className="msg assistant">
                <div className="msg-label">
                  AI {m.version ? <span className="tag">v{m.version}</span> : null}
                  {m.version ? (
                    <a className="link small" href={api.versionDownloadUrl(project.id, m.version)}>
                      Download v{m.version}
                    </a>
                  ) : null}
                </div>
                <div className="md">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content || ''}</ReactMarkdown>
                </div>
              </div>
            )
          return (
            <div key={m.id} className="msg error">
              <div className="msg-label">Run did not complete</div>
              <div>{m.content}</div>
              {m === lastMsg && !busy && run && (
                <button className="btn small" onClick={() => onRetry(run)}>
                  ↻ Retry / continue
                </button>
              )}
            </div>
          )
        })}
      </div>

      <form className="composer" onSubmit={send}>
        {busy ? (
          <div className="composer-busy">
            <span className="spinner" /> AI is working on this project…
            <button type="button" className="btn small danger" onClick={onCancel}>
              Stop
            </button>
          </div>
        ) : (
          <div className="chips small-chips">
            {SUGGESTIONS.map((s) => (
              <button type="button" key={s} className="chip" onClick={() => setText(s)}>
                {s}
              </button>
            ))}
          </div>
        )}
        {error && <div className="banner error">{error}</div>}
        <textarea
          rows={3}
          value={text}
          disabled={busy || sending}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send()
          }}
          placeholder={
            project.current_version
              ? 'Describe the change the student asked for… (Ctrl+Enter to send)'
              : 'Add a note and send to (re)start the build… (Ctrl+Enter)'
          }
        />
        <div className="composer-actions">
          <span className="muted small">Each completed change creates a new downloadable version.</span>
          <button className="btn primary" disabled={busy || sending || !text.trim()}>
            {project.current_version ? 'Apply change' : 'Send'}
          </button>
        </div>
      </form>
    </section>
  )
}
