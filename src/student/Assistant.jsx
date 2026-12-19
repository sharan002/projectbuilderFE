import { Fragment, useEffect, useRef, useState } from 'react'
import { student } from '../api.js'
import Icon from '../lib/Icons.jsx'

// Project assistant: a small chat window in the corner of the student portal. It answers questions about
// the team's own project (details, reviews, released presentation/report and project code).
// The conversation is kept in this browser (localStorage, per team) and sent with each question.

const KEEP = 40
const storeKey = (teamId) => `pr_assistant_${teamId}`

function loadChat(teamId) {
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey(teamId)) || '[]')
    return Array.isArray(saved) ? saved.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string') : []
  } catch { return [] }
}

function saveChat(teamId, messages) {
  try { localStorage.setItem(storeKey(teamId), JSON.stringify(messages.slice(-KEEP))) } catch { /* storage full or blocked */ }
}

const STARTERS = [
  'Explain my project in simple words',
  'How do I run my project?',
  'What should I prepare for my next review?',
  'Ask me viva questions on my project',
]

// ---- tiny, safe markdown: ``` code blocks, `code`, **bold**, "-"/"1." lists, paragraphs (no HTML injection)

function inline(text) {
  const parts = text.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/g)
  return parts.map((p, i) => {
    if (p.startsWith('`') && p.endsWith('`') && p.length > 2) return <code key={i}>{p.slice(1, -1)}</code>
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return <b key={i}>{p.slice(2, -2)}</b>
    return <Fragment key={i}>{p}</Fragment>
  })
}

function Markdown({ text }) {
  const blocks = []
  const chunks = text.split(/```/)
  chunks.forEach((chunk, ci) => {
    if (ci % 2 === 1) {
      const body = chunk.replace(/^[\w+-]*\n/, '')
      blocks.push(<pre key={`c${ci}`}><code>{body.replace(/\n$/, '')}</code></pre>)
      return
    }
    let list = null
    const flush = () => {
      if (list) blocks.push(list.ordered ? <ol key={`l${ci}-${blocks.length}`}>{list.items}</ol> : <ul key={`l${ci}-${blocks.length}`}>{list.items}</ul>)
      list = null
    }
    chunk.split('\n').forEach((line, li) => {
      const bullet = line.match(/^\s*[-*•]\s+(.*)$/)
      const num = line.match(/^\s*\d+[.)]\s+(.*)$/)
      if (bullet || num) {
        const ordered = !!num
        if (!list || list.ordered !== ordered) { flush(); list = { ordered, items: [] } }
        list.items.push(<li key={li}>{inline((bullet || num)[1])}</li>)
        return
      }
      flush()
      const heading = line.match(/^#{1,4}\s+(.*)$/)
      if (heading) blocks.push(<p key={`h${ci}-${li}`} className="as-h">{inline(heading[1])}</p>)
      else if (line.trim()) blocks.push(<p key={`p${ci}-${li}`}>{inline(line)}</p>)
    })
    flush()
  })
  return <>{blocks}</>
}

export default function Assistant({ team }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState(() => loadChat(team.id))
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => { saveChat(team.id, messages) }, [team.id, messages])
  useEffect(() => {
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
      inputRef.current?.focus()
    }
  }, [open, messages, busy])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  async function ask(question) {
    const q = question.trim()
    if (!q || busy) return
    const next = [...messages, { role: 'user', content: q }]
    setMessages(next)
    setText('')
    setError('')
    setBusy(true)
    try {
      const { reply } = await student.askAssistant(next.slice(-24))
      setMessages((m) => [...m, { role: 'assistant', content: reply }])
    } catch (e) {
      setError(e.message || 'Something went wrong. Try again.')
      setMessages((m) => m.slice(0, -1))
      setText(q)
    } finally {
      setBusy(false)
    }
  }

  const clear = () => {
    if (messages.length && !window.confirm('Clear this conversation?')) return
    setMessages([])
    setError('')
  }

  return (
    <>
      {open && (
        <section className="assistant" role="dialog" aria-label="Project assistant">
          <header className="as-top">
            <div>
              <b>Project assistant</b>
              <small>Ask anything about {team.title || 'your project'}</small>
            </div>
            <button className="icon-btn" onClick={clear} title="Clear conversation" aria-label="Clear conversation" disabled={busy}><Icon name="trash" size={16} /></button>
            <button className="icon-btn" onClick={() => setOpen(false)} title="Close" aria-label="Close assistant"><Icon name="x" size={16} /></button>
          </header>

          <div className="as-list" ref={listRef} aria-live="polite">
            {messages.length === 0 && (
              <div className="as-empty">
                <p>Hi! I know your project, your reviews and the files your counsellor has released. What would you like to know?</p>
                <div className="as-starters">
                  {STARTERS.map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`as-msg ${m.role}`}>
                {m.role === 'assistant' ? <Markdown text={m.content} /> : <p>{m.content}</p>}
              </div>
            ))}
            {busy && <div className="as-msg assistant as-typing" aria-label="The assistant is typing"><i /><i /><i /></div>}
            {error && <p className="error as-error">{error}</p>}
          </div>

          <form className="as-input" onSubmit={(e) => { e.preventDefault(); ask(text) }}>
            <textarea ref={inputRef} rows={1} value={text} maxLength={4000} placeholder="Type your question…" aria-label="Your question"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(text) } }} />
            <button className="btn primary sm" type="submit" disabled={busy || !text.trim()} aria-label="Send"><Icon name="send" size={16} /></button>
          </form>
        </section>
      )}
      <button className={`as-fab${open ? ' on' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open}
        aria-label={open ? 'Close project assistant' : 'Open project assistant'} title="Project assistant">
        <Icon name={open ? 'x' : 'sparkle'} size={22} />
        {!open && <span>Ask AI</span>}
      </button>
    </>
  )
}
