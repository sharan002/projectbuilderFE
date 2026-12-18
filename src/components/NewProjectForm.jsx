import { useEffect, useState } from 'react'
import { api } from '../api'
import AttachmentPicker from './AttachmentPicker'
import RunOptions, { defaultOptions } from './RunOptions'

const STACKS = [
  'React + FastAPI + MongoDB',
  'React + Node.js (Express) + MongoDB',
  'React + Spring Boot + MySQL',
  'Angular + Node.js + PostgreSQL',
  'Django + PostgreSQL',
  'Flask + SQLite + Bootstrap',
  'PHP + MySQL',
  'Python ML (scikit-learn) + Streamlit',
]

const EXAMPLE =
  'Build a Smart Library Management System for a college library. Admins manage books (add/edit/delete, ' +
  'categories, copies) and members. Students can register and log in, search and filter books, reserve and ' +
  'borrow books, and see due dates. Calculate fines automatically for late returns. Add a dashboard with charts ' +
  'of the most borrowed books and overdue items. Admin and student roles.'

export default function NewProjectForm({ onCreated, config }) {
  const [prompt, setPrompt] = useState('')
  const [details, setDetails] = useState({ title: '', student_name: '', tech_stack: '' })
  const [files, setFiles] = useState([])
  const [options, setOptions] = useState(defaultOptions(config, 'build'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setDetails({ ...details, [k]: e.target.value })

  useEffect(() => {
    if (config) setOptions(defaultOptions(config, 'build'))
  }, [config])

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    let project
    try {
      ;({ project } = await api.createProject({ ...details, description: prompt.trim(), start_build: false }))
    } catch (err) {
      setError(err.message)
      setBusy(false)
      return
    }
    try {
      for (const f of files) await api.uploadAttachment(project.id, f, 'project')
      await api.startRun(project.id, '', 'build', options)
    } catch (err) {
      alert(`The project was created, but it could not start: ${err.message}\nOpen it and send a message to start the build.`)
    } finally {
      setBusy(false)
      onCreated(project)
    }
  }

  return (
    <div className="new-project">
      <form className="card form" onSubmit={submit}>
        <h1>What should we build?</h1>
        <p className="muted">
          Describe the student's project in your own words, or paste a prompt. The builder writes the complete project,
          checks it, and gives you a ZIP the student can run with only Docker installed.
        </p>

        <label>
          Project description or prompt
          <textarea
            required
            minLength={10}
            rows={10}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g. Build a hostel management system for our college. Students apply for rooms, wardens approve them, and admins see reports…"
          />
        </label>
        <div className="row-between">
          <button type="button" className="link small" onClick={() => setPrompt(EXAMPLE)}>
            Fill an example
          </button>
          <AttachmentPicker
            files={files}
            onChange={setFiles}
            disabled={busy}
            maxFiles={config?.max_attachments_per_run || 6}
            maxMb={config?.max_attachment_mb || 8}
            label="📎 Attach synopsis / screenshots"
          />
        </div>

        <details className="more-details">
          <summary>More details (optional)</summary>
          <div className="more-details-body">
            <div className="row2">
              <label>
                Project title
                <input value={details.title} onChange={set('title')} placeholder="Leave empty to name it automatically" />
              </label>
              <label>
                Student name
                <input value={details.student_name} onChange={set('student_name')} placeholder="e.g. Priya S." />
              </label>
            </div>
            <label>
              Technology
              <input
                list="stacks"
                value={details.tech_stack}
                onChange={set('tech_stack')}
                placeholder="Leave empty to choose automatically (or name it in your prompt)"
              />
              <datalist id="stacks">
                {STACKS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </label>
            <div className="chips">
              <button
                type="button"
                className={`chip ${details.tech_stack === '' ? 'on' : ''}`}
                onClick={() => setDetails({ ...details, tech_stack: '' })}
              >
                Choose automatically
              </button>
              {STACKS.map((s) => (
                <button
                  type="button"
                  key={s}
                  className={`chip ${details.tech_stack === s ? 'on' : ''}`}
                  onClick={() => setDetails({ ...details, tech_stack: s })}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="field">
              <span>Build settings</span>
              <RunOptions config={config} value={options} onChange={setOptions} disabled={busy} />
            </div>
          </div>
        </details>

        {error && <div className="banner error">{error}</div>}
        <div className="form-actions">
          <span className="muted small">A build usually takes 5–20 minutes. You can watch progress live.</span>
          <button className="btn primary" disabled={busy || prompt.trim().length < 10}>
            {busy ? 'Starting…' : 'Build project'}
          </button>
        </div>
      </form>
    </div>
  )
}
