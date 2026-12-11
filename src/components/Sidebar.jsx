import { useState } from 'react'

export const STATUS_LABEL = {
  new: 'New',
  building: 'Working…',
  ready: 'Ready',
  failed: 'Needs attention',
  cancelled: 'Stopped',
}

export default function Sidebar({ projects, selectedId, onSelect, onNew }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown = q
    ? projects.filter((p) =>
        [p.title, p.student_name, p.tech_stack].some((v) => (v || '').toLowerCase().includes(q)),
      )
    : projects

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">⚙</span>
        <div>
          <div className="brand-name">AI Project Builder</div>
          <div className="brand-sub">for education counsellors</div>
        </div>
      </div>
      <button className="btn primary block" onClick={onNew}>
        + New project
      </button>
      <input
        className="search"
        placeholder="Search projects or students…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="project-list">
        {shown.length === 0 && <div className="muted small pad">No projects yet.</div>}
        {shown.map((p) => (
          <button
            key={p.id}
            className={`project-item ${p.id === selectedId ? 'active' : ''}`}
            onClick={() => onSelect(p.id)}
            title={p.title}
          >
            <span className={`dot ${p.status}`} />
            <span className="project-item-body">
              <span className="project-title">{p.title}</span>
              <span className="project-meta">
                {p.student_name ? `${p.student_name} · ` : ''}
                {p.current_version ? `v${p.current_version}` : STATUS_LABEL[p.status] || p.status}
                {p.status === 'building' ? ' · working…' : ''}
              </span>
            </span>
          </button>
        ))}
      </div>
    </aside>
  )
}
