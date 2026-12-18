import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { api } from '../api'
import ActivityLog from './ActivityLog'
import AttachmentPicker from './AttachmentPicker'
import RunOptions, { defaultOptions } from './RunOptions'
import { useCanDownload } from '../counsellor/me.js'

// One chat box: the AI decides whether a message needs a change (new version) or just a reply.
const SUGGESTIONS = [
  'Change the colour theme to blue',
  'Add a feedback page for students',
  'Explain this project in simple words',
  'Write 10 viva questions with answers',
]

function Md({ children }) {
  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children || ''}</ReactMarkdown>
    </div>
  )
}

function Coverage({ items }) {
  if (!items?.length) return null
  return (
    <details className="coverage">
      <summary>✔ Checked: {items.length} requirement{items.length > 1 ? 's' : ''} covered</summary>
      <ul>
        {items.map((c, i) => (
          <li key={i}>
            <span>{c.requirement}</span>
            <span className="muted mono small"> — {c.files.join(', ')}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}

export default function ChatPanel({
  project,
  config,
  messages,
  runsById,
  activeRunId,
  onStart,
  onCancel,
  onRetry,
  onViewChanges,
  onLiveEvent,
}) {
  const canDownload = useCanDownload()
  const [text, setText] = useState('')
  const [options, setOptions] = useState(defaultOptions(config, 'chat'))
  const [showSettings, setShowSettings] = useState(false)
  const [files, setFiles] = useState([])
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef(null)
  const busy = !!activeRunId
  const hasVersion = !!project.current_version

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages.length])

  useEffect(() => {
    // Before the first build a message starts a build, which has its own default effort.
    if (!config) return
    const d = defaultOptions(config, hasVersion ? 'chat' : 'build')
    setOptions((o) => ({ ...o, model: o.model || d.model, effort: d.effort }))
  }, [config, hasVersion])

  const send = async (e) => {
    e?.preventDefault()
    if (!text.trim() || busy) return
    setSending(true)
    setError('')
    try {
      await onStart(text.trim(), options, files)
      setText('')
      setFiles([])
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
          <Md>{project.description}</Md>
          {project.extra_requirements && <div className="muted small">Extra: {project.extra_requirements}</div>}
        </div>

        {messages.map((m) => {
          const run = m.run_id ? runsById[m.run_id] : null
          if (m.role === 'user')
            return (
              <div key={m.id}>
                <div className="msg user">
                  <div className="msg-label">{m.kind === 'build' ? 'Build request' : 'You'}</div>
                  <div className="pre-wrap">{m.content}</div>
                  {m.attachments?.length > 0 && (
                    <div className="attachments">
                      {m.attachments.map((a) => (
                        <a key={a.id} className="attachment-chip" href={api.attachmentUrl(a.id)} target="_blank" rel="noreferrer">
                          {a.media_type?.startsWith('image/') ? '🖼' : '📄'} {a.name}
                        </a>
                      ))}
                    </div>
                  )}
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
                  Builder {m.version ? <span className="tag">v{m.version}</span> : null}
                  {m.version ? (
                    <>
                      {canDownload && (
                        <a className="link small" href={api.versionDownloadUrl(project.id, m.version)}>
                          Download v{m.version}
                        </a>
                      )}
                      {m.version > 1 && (
                        <button className="link small" onClick={() => onViewChanges(m.version)}>
                          See what changed
                        </button>
                      )}
                    </>
                  ) : null}
                </div>
                <Md>{m.content}</Md>
                <Coverage items={m.coverage} />
              </div>
            )
          if (m.role === 'answer' || m.role === 'plan')
            return (
              <div key={m.id} className="msg answer">
                <div className="msg-label">Builder</div>
                <Md>{m.content}</Md>
              </div>
            )
          return (
            <div key={m.id} className="msg error">
              <div className="msg-label">Something went wrong</div>
              <div>{m.content}</div>
              {m === lastMsg && !busy && run && (
                <button className="btn small" onClick={() => onRetry(run)}>
                  ↻ Try again
                </button>
              )}
            </div>
          )
        })}
      </div>

      <form className="composer" onSubmit={send}>
        {busy ? (
          <div className="composer-busy">
            <span className="spinner" /> Working on this project…
            <button type="button" className="btn small danger" onClick={onCancel}>
              Stop
            </button>
          </div>
        ) : (
          hasVersion && (
            <div className="chips small-chips">
              {SUGGESTIONS.map((s) => (
                <button type="button" key={s} className="chip" onClick={() => setText(s)}>
                  {s}
                </button>
              ))}
            </div>
          )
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
            hasVersion
              ? 'Type a message: ask a question or describe what to change. You can also paste a prompt. (Ctrl+Enter to send)'
              : 'Add a note and send to (re)start the build… (Ctrl+Enter)'
          }
        />
        {!busy && (
          <div className="composer-options">
            <AttachmentPicker
              files={files}
              onChange={setFiles}
              disabled={sending}
              maxFiles={config?.max_attachments_per_run || 6}
              maxMb={config?.max_attachment_mb || 8}
            />
            <button type="button" className="link small" onClick={() => setShowSettings(!showSettings)}>
              ⚙ Settings {showSettings ? '▴' : '▾'}
            </button>
          </div>
        )}
        {!busy && showSettings && <RunOptions config={config} value={options} onChange={setOptions} disabled={sending} />}
        <div className="composer-actions">
          <span className="muted small">Changes are saved as a new version you can download.</span>
          <button className="btn primary" disabled={busy || sending || !text.trim()}>
            Send
          </button>
        </div>
      </form>
    </section>
  )
}
