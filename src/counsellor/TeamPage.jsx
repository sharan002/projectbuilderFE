import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, useNavigate, useParams } from 'react-router-dom'
import { counsellor } from '../api.js'
import { DownloadLink, fmtDate, fmtSize } from '../lib/files.jsx'
import Icon from '../lib/Icons.jsx'
import { MOD_KEY, REVIEWS, statusText } from '../lib/reviews.js'
import { useCanDownload } from './me.js'
import PreviewModal from './PreviewModal.jsx'

const PILL = { open: '', submitted: 'warn', returned: 'warn', approved: 'ok' }

export default function TeamPage() {
  const { teamId, '*': rest } = useParams()
  const navigate = useNavigate()
  const [team, setTeam] = useState(null)
  const [error, setError] = useState('')
  const load = useCallback(() => counsellor.team(teamId).then((t) => { setTeam(t); setError('') }).catch((e) => setError(e.message)), [teamId])
  useEffect(() => { load() }, [load])

  // Poll while something is being generated.
  const busy = team && (team.builder_project?.busy || REVIEWS.some((r) => (team.reviews[r.key].preparing || []).length > 0) ||
    REVIEWS.some((r) => Object.entries(team.reviews[r.key].jobs || {}).some(([w, j]) => w !== 'project' && j?.status === 'running')))
  useEffect(() => {
    if (!busy) return
    const t = setInterval(load, 4000)
    return () => clearInterval(t)
  }, [busy, load])

  if (error && !team) return <div className="cs-page"><div className="error">{error}</div></div>
  if (!team) return <div className="cs-page"><p className="muted">Loading…</p></div>

  const key = rest || REVIEWS.find((r) => team.reviews[r.key].status === 'submitted')?.key
    || REVIEWS.find((r) => team.reviews[r.key].status !== 'approved')?.key || 'third'
  if (!REVIEWS.some((r) => r.key === key)) return <Navigate to={`/counsellor/teams/${teamId}`} replace />

  const remove = async () => {
    if (!window.confirm(`Delete the team "${team.title}", its project and all its uploaded and generated files? The phone number can then register again.`)) return
    await counsellor.deleteTeam(teamId)
    navigate('/counsellor/teams')
  }

  return (
    <div className="cs-page">
      <Link to="/counsellor/teams" className="back"><Icon name="arrowLeft" size={16} />All teams</Link>
      <div className="cs-head">
        <div>
          <span className="lbl">{[team.domain, team.own ? 'own project' : team.catalog ? `from catalogue: ${team.catalog.title}` : ''].filter(Boolean).join(' · ')}</span>
          <h1>{team.title}</h1>
          <p className="muted">{team.members[0]?.name} · +91 {team.phone}{team.email ? ` · ${team.email}` : ''} · {team.college}</p>
        </div>
        <div className="row-gap">
          <span className={`status ${team.confirmed ? 'ok' : 'warn'}`}>{team.confirmed ? 'Topic confirmed' : 'Topic not confirmed'}</span>
          <button className="btn sm" onClick={async () => {
            const msg = team.confirmed ? 'Unlock the topic so the team can change the title and description?' : 'Confirm and lock this topic for the team?'
            if (window.confirm(msg)) setTeam(await counsellor.editTeam(teamId, { confirmed: !team.confirmed }))
          }}>{team.confirmed ? <><Icon name="lock" size={16} />Unlock topic</> : 'Confirm topic'}</button>
          <button className="btn sm danger-text" onClick={remove}><Icon name="trash" size={16} />Delete</button>
        </div>
      </div>

      <div className="team-layout">
        <div>
          <nav className="tabs" aria-label="Reviews">
            {REVIEWS.map((r) => {
              const st = team.reviews[r.key]
              return (
                <NavLink key={r.key} to={`/counsellor/teams/${teamId}/${r.key}`} className={() => `tab${r.key === key ? ' active' : ''}`}>
                  {r.label}<span className={`count ${PILL[st.status]}`}>{statusText(r.key, st)}{r.key === MOD_KEY && team.modifications?.count ? ` · ${team.modifications.count}` : ''}</span>
                </NavLink>
              )
            })}
          </nav>
          <ReviewPanel key={key} team={team} stageKey={key} setTeam={setTeam} reload={load} />
        </div>
        <TeamAside team={team} setTeam={setTeam} />
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- one review

function ReviewPanel({ team, stageKey, setTeam, reload }) {
  const stage = team.stages.find((s) => s.key === stageKey)
  const r = team.reviews[stageKey]
  const [note, setNote] = useState(r.counsellor_note || '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const act = async (fn) => {
    setErr('')
    setBusy(true)
    try {
      const out = await fn()
      if (out?.reviews) setTeam(out)
      else if (out?.team) setTeam(out.team)
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  const id = team.id
  const outputs = r.outputs || {}
  const inherited = !r.template && r.template_from
  const isMod = stageKey === MOD_KEY
  const accepted = isMod && r.request_status === 'accepted'
  const mods = team.modifications || { count: 0, history: [] }
  const canRelease = r.status === 'submitted'
  const problems = r.problems || []
  const preparing = r.preparing || []
  const canDownload = useCanDownload()
  const [preview, setPreview] = useState(null)
  const fileLinks = (slot, label) => <>
    {' '}<button className="link-btn" onClick={() => setPreview({ slot, label })}>Preview</button>
    {canDownload && <> · <a href={counsellor.fileUrl(id, stageKey, slot)}>Download</a></>}
  </>

  return (
    <section className="pane review-panel">
      <div className="pane-head">
        <div>
          <h2>{stage.label}</h2>
          <p className="muted lead-in">
            {isMod && `Modification requests from the team: ${mods.count}${mods.history?.length ? ` (${mods.history.length} released)` : ''}. `}
            {r.status === 'open' && (isMod ? (r.unlocked ? 'No modification request is open right now.' : r.locked_reason) : r.unlocked ? 'The team has not submitted this review yet. You can still prepare files.' : r.locked_reason)}
            {r.status === 'submitted' && !isMod && `Submitted ${fmtDate(r.submitted_at)}. Generate the files, check them, then approve to release them to the team.`}
            {r.status === 'submitted' && isMod && (accepted
              ? `Request #${r.request_no} accepted ${fmtDate(r.accepted_at)}${r.accepted_by ? ` by ${r.accepted_by}` : ''}. Update the project, check it, then release it to the team.`
              : `Request #${r.request_no} sent ${fmtDate(r.submitted_at)}. Accept it to allow the project to be rebuilt, or send it back with a note.`)}
            {r.status === 'returned' && 'Sent back to the team. They will resubmit after making the change.'}
            {r.status === 'approved' && `Approved ${fmtDate(r.approved_at)}${r.approved_by ? ` by ${r.approved_by}` : ''}. The team can download the files.`}
            {!canDownload && ' Use Preview to check each file before approving.'}
          </p>
        </div>
        <span className={`status ${PILL[r.status]}`}>{statusText(stageKey, r)}</span>
      </div>
      {isMod && r.status === 'submitted' && (
        <div className={`note${accepted ? ' ok' : ''}`}>
          <b>Modification request #{r.request_no}</b>
          {(r.request_added?.length > 0 || r.request_removed?.length > 0)
            ? <p>{[r.request_added?.length && `Add: ${r.request_added.join(', ')}`, r.request_removed?.length && `Remove: ${r.request_removed.join(', ')}`].filter(Boolean).join(' · ')}</p>
            : <p>No feature changes; see the team’s note.</p>}
          {r.student_note && <p className="pre">“{r.student_note}”</p>}
          {!accepted && <p className="muted small-text">Approve the request below: the project is then rebuilt and the updated files reach the team automatically. To refuse, write a note and send it back.</p>}
        </div>
      )}

      <h3 className="sub first">From the team</h3>
      <div className="kv">
        <div><span>PPT template</span>
          {r.template ? <span>{r.template.name} · {fmtSize(r.template.size)}{fileLinks('template', 'PPT template')}</span>
            : inherited ? <span>Same as the {r.template_from}</span> : <span className="muted">Not uploaded (the default design will be used)</span>}
        </div>
        {stage.report && <div><span>Report</span>
          <span>{r.want_report ? 'Requested' : 'Not requested'}
            {r.report_template && <> · template {r.report_template.name}{fileLinks('report_template', 'Report template')}</>}</span>
        </div>}
        {stage.features && <div><span>Features</span><span>{team.features.filter((f) => !f.removed).length} in the list (see the side panel)</span></div>}
        {r.student_note && <div><span>Note</span><span className="pre">{r.student_note}</span></div>}
      </div>

      {stage.project && <ProjectCard team={team} stageKey={stageKey} act={act} busy={busy} reload={reload} locked={isMod && !accepted} />}

      <OutputCard what="ppt" label="Presentation" accept=".pptx" team={team} stageKey={stageKey} act={act} busy={busy}
        hint={stage.project && !outputs.zip ? 'Tip: build the project first, so the slides describe what was actually implemented.' : ''} />
      {stage.report && (
        <OutputCard what="report" label="Report" accept=".docx,.pdf" team={team} stageKey={stageKey} act={act} busy={busy}
          hint={r.want_report ? 'The team asked for a report.' : 'Optional: the team did not ask for a report.'} />
      )}

      <h3 className="sub">Approval</h3>
      <div className="approve-box">
        <label htmlFor="c-note">Note for the team <span className="opt">{r.status === 'approved' ? 'Shown with the files' : 'Required to send back'}</span></label>
        <textarea id="c-note" rows="3" value={note} onChange={(e) => setNote(e.target.value)} maxLength={3000}
          placeholder="For example: Slides 6 and 7 cover your base papers. Practise the architecture slide for the viva." />
        {err && <div className="error">{err}</div>}
        <div className="row-gap">
          {r.status !== 'approved' ? <>
            <button className="btn primary" disabled={busy || !canRelease}
              onClick={() => act(() => counsellor.approve(id, stageKey, note))}>
              <Icon name="check" size={16} />{isMod ? 'Approve request' : 'Approve'}
            </button>
            <button className="btn" disabled={busy || !note.trim()} onClick={() => act(() => counsellor.returnReview(id, stageKey, note))}>
              <Icon name="undo" size={16} />Send back to team
            </button>
            {!canRelease && <span className="muted small-text">You can approve after the team submits.</span>}
            <span className="muted small-text">Approving generates the {stage.project ? 'project, ' : ''}presentation{stage.report ? ' and report (if requested)' : ''} automatically.</span>
          </> : (
            <>
              <button className="btn" disabled={busy || preparing.length > 0} onClick={() => act(() => counsellor.reopen(id, stageKey))}>
                <Icon name="undo" size={16} />Undo approval
              </button>
              {problems.length > 0 && <button className="btn primary" disabled={busy} onClick={() => act(() => counsellor.retry(id, stageKey))}>
                <Icon name="refresh" size={16} />Retry failed files
              </button>}
              {preparing.length > 0 && <span className="muted small-text">Generating: {preparing.map((w) => ({ zip: 'project', ppt: 'presentation', report: 'report' }[w])).join(', ')}…</span>}
            </>
          )}
        </div>
      </div>
      {isMod && mods.history?.length > 0 && <>
        <h3 className="sub">Earlier modifications</h3>
        <ul className="mod-history">
          {[...mods.history].reverse().map((h) => (
            <li key={h.n}>
              <b>Request #{h.n}</b>
              <small className="muted block">{[h.requested_at && `sent ${fmtDate(h.requested_at)}`, h.accepted_by && `accepted by ${h.accepted_by}`,
                h.approved_at && `released ${fmtDate(h.approved_at)}`, h.project_version && `project v${h.project_version}`].filter(Boolean).join(' · ')}</small>
              {(h.added?.length > 0 || h.removed?.length > 0) && <small className="block">{[h.added?.length && `Added: ${h.added.join(', ')}`, h.removed?.length && `Removed: ${h.removed.join(', ')}`].filter(Boolean).join(' · ')}</small>}
              {h.note && <small className="block pre">“{h.note}”</small>}
              <span className="row-gap">
                {Object.keys(h.outputs || {}).map((w) => (
                  <button key={w} className="link-btn" onClick={() => setPreview({ slot: w, label: `Request #${h.n}: ${w === 'zip' ? 'project' : w === 'ppt' ? 'presentation' : 'report'}`, n: h.n })}>
                    Preview {w === 'zip' ? 'project' : w === 'ppt' ? 'presentation' : 'report'}
                  </button>
                ))}
                {canDownload && Object.keys(h.outputs || {}).map((w) => <a key={`d${w}`} href={counsellor.historyFileUrl(id, h.n, w)}>Download {w}</a>)}
              </span>
            </li>
          ))}
        </ul>
      </>}
      {preview && <PreviewModal teamId={id} stageKey={stageKey} slot={preview.slot} label={preview.label} historyN={preview.n} onClose={() => setPreview(null)} />}
    </section>
  )
}

function JobLine({ job, label }) {
  if (!job) return null
  if (job.status === 'running') return <p className="job running"><span className="spin" />{job.progress ? `${job.progress}…` : `Generating the ${label.toLowerCase()}…`} {label === 'Report' ? 'A full report takes about 3–8 minutes.' : 'This usually takes 1–4 minutes.'}</p>
  if (job.status === 'failed') return <p className="job failed"><Icon name="alert" size={16} />{job.error || 'Generation failed.'}</p>
  return null
}

function OutputCard({ what, label, accept, team, stageKey, act, busy, hint }) {
  const r = team.reviews[stageKey]
  const file = (r.outputs || {})[what]
  const job = (r.jobs || {})[what]
  const running = job?.status === 'running'
  const [open, setOpen] = useState(false)
  const [instructions, setInstructions] = useState(job?.instructions || '')
  const [showPreview, setShowPreview] = useState(false)
  const canDownload = useCanDownload()
  const approved = r.status === 'approved'
  const generate = () => act(async () => {
    const out = await counsellor.generate(team.id, stageKey, what, instructions)
    setOpen(false)
    return out
  })
  return (
    <div className={`out-card${file ? ' has' : ''}`}>
      <div className="out-head">
        <div className="ic"><Icon name={what === 'ppt' ? 'slides' : 'file'} /></div>
        <div>
          <b>{label}</b>
          <small>{file ? `${file.name} · ${fmtSize(file.size)} · ${fmtDate(file.at)}${file.by ? ` · ${file.by}` : ''}` : 'Not generated yet'}</small>
          {hint && <small className="hint-line">{hint}</small>}
        </div>
        <div className="acts">
          {file && <button className="btn sm" onClick={() => setShowPreview(true)}><Icon name="eye" size={16} />Preview</button>}
          {file && canDownload && <DownloadLink href={counsellor.fileUrl(team.id, stageKey, what)} label="Download" />}
          {!approved && <>
            <button className={`btn sm${file ? '' : ' primary'}`} disabled={busy || running} onClick={() => (file ? setOpen(!open) : generate())}>
              <Icon name={file ? 'refresh' : 'sparkle'} size={16} />{file ? 'Regenerate' : 'Generate'}
            </button>
          </>}
        </div>
      </div>
      <JobLine job={job} label={label} />
      {!approved && !file && !running && (
        <button className="link-btn" onClick={() => setOpen(!open)}>{open ? 'Hide instructions' : 'Add instructions'}</button>
      )}
      {open && !approved && (
        <div className="instr">
          <textarea rows="3" value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={4000}
            placeholder="Optional. For example: 15 slides, add a slide on the ER diagram, use the guide name Dr. S. Priya." />
          <button className="btn sm primary" disabled={busy || running} onClick={generate}><Icon name="sparkle" size={16} />{file ? 'Generate again' : 'Generate'}</button>
        </div>
      )}
      {showPreview && <PreviewModal teamId={team.id} stageKey={stageKey} slot={what} label={label} onClose={() => setShowPreview(false)} />}
    </div>
  )
}

function ProjectCard({ team, stageKey, act, busy, reload, locked }) {
  const r = team.reviews[stageKey]
  const file = (r.outputs || {}).zip
  const job = (r.jobs || {}).project
  const project = team.builder_project
  const running = project?.busy
  const [plan, setPlan] = useState(null)
  const [instruction, setInstruction] = useState('')
  const [err, setErr] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const canDownload = useCanDownload()
  const approved = r.status === 'approved'

  const openPlan = async () => {
    setErr('')
    try {
      const p = await counsellor.projectPlan(team.id, stageKey)
      setPlan(p)
      setInstruction(p.instruction)
    } catch (x) {
      setErr(x.message)
    }
  }
  const start = () => act(async () => {
    const out = await counsellor.runProject(team.id, stageKey, instruction)
    setPlan(null)
    return out
  })
  const modeText = plan && {
    copy: `Copies “${plan.base?.title}” (v${plan.base?.version}) into a separate project for this team, then customises it.`,
    new: 'There is no built project to start from, so a new project is built from the description and features.',
    update: `Updates the team’s project “${plan.project?.title}” (now v${plan.project?.version}).`,
  }[plan.mode]

  return (
    <div className={`out-card${file ? ' has' : ''}`}>
      <div className="out-head">
        <div className="ic"><Icon name="code" /></div>
        <div>
          <b>Complete project (ZIP)</b>
          <small>{file ? `${file.name} · ${fmtSize(file.size)} · version ${r.project_version ?? '?'} · ${fmtDate(file.at)}`
            : project ? `Team project v${project.version}${running ? ' · building…' : ''}` : 'No project for this team yet'}</small>
        </div>
        <div className="acts">
          {file && <button className="btn sm" onClick={() => setShowPreview(true)}><Icon name="eye" size={16} />Preview</button>}
          {file && canDownload && <DownloadLink href={counsellor.fileUrl(team.id, stageKey, 'zip')} label="Download" />}
          {project && <Link className="btn sm" to={`/counsellor/builder/${project.id}`}><Icon name="external" size={16} />Open in builder</Link>}
          {!approved && <>
            <button className={`btn sm${file ? '' : ' primary'}`} disabled={busy || running || locked} onClick={openPlan}
              title={locked ? 'Accept the modification request first' : undefined}>
              <Icon name="code" size={16} />{project ? 'Update project' : 'Generate project'}
            </button>
            {project && project.version > 0 && (
              <button className="btn sm" disabled={busy || running} onClick={() => act(() => counsellor.attachVersion(team.id, stageKey))}
                title="Use the project's latest version as this review's ZIP">Attach v{project.version}</button>
            )}
          </>}
        </div>
      </div>
      {locked && !running && <p className="muted small-text">The project can be rebuilt after you accept the team’s modification request.</p>}
      {running && <p className="job running"><span className="spin" />The project is being built in the project builder. A build takes 5–20 minutes; the ZIP is attached here when it finishes. <Link to={`/counsellor/builder/${project.id}`}>Watch it live</Link></p>}
      {!running && job?.status === 'failed' && <p className="job failed"><Icon name="alert" size={16} />{job.error}</p>}
      {err && <div className="error">{err}</div>}
      {plan && (
        <div className="instr">
          <p className="muted small-text">{modeText}</p>
          <label htmlFor="proj-instr">Build instructions (edit if needed)</label>
          <textarea id="proj-instr" rows="10" value={instruction} onChange={(e) => setInstruction(e.target.value)} />
          <div className="row-gap">
            <button className="btn sm primary" disabled={busy || instruction.trim().length < 5} onClick={start}><Icon name="sparkle" size={16} />Start</button>
            <button className="btn sm" onClick={() => setPlan(null)}>Cancel</button>
            <button className="btn sm ghost" onClick={reload}>Refresh</button>
          </div>
        </div>
      )}
      {showPreview && <PreviewModal teamId={team.id} stageKey={stageKey} slot="zip" label="Complete project (ZIP)" onClose={() => setShowPreview(false)} />}
    </div>
  )
}

// ---------------------------------------------------------------- side panel

function TeamAside({ team, setTeam }) {
  const [editing, setEditing] = useState(false)
  const canDownload = useCanDownload()
  return (
    <aside className="team-aside">
      <section className="aside-box">
        <div className="aside-head"><h3>Team</h3></div>
        <ol className="members-list">
          {team.members.map((m, i) => <li key={i}><span>{m.name}{i === 0 && <em> · lead</em>}</span><small>{m.roll}</small></li>)}
        </ol>
        <dl className="facts plain tight">
          <div><dt>Degree</dt><dd>{team.degree || '—'}</dd></div>
          <div><dt>Department</dt><dd>{team.department || '—'}</dd></div>
          <div><dt>Guide</dt><dd>{team.guide || '—'}</dd></div>
          <div><dt>Base papers</dt><dd>{team.papers.length} of {team.base_papers}</dd></div>
        </dl>
        {team.papers.map((p) => (canDownload
          ? <a key={p.id} className="paper-link" href={counsellor.paperUrl(team.id, p.id)}><Icon name="file" size={15} />{p.name}</a>
          : <span key={p.id} className="paper-link"><Icon name="file" size={15} />{p.name}</span>
        ))}
      </section>

      <section className="aside-box">
        <div className="aside-head">
          <h3>Project</h3>
          <button className="link-btn" onClick={() => setEditing(!editing)}>{editing ? 'Close' : 'Edit'}</button>
        </div>
        {editing ? <EditDetails team={team} setTeam={setTeam} done={() => setEditing(false)} /> : <>
          <p className="aside-text">{team.description}</p>
          {team.tech_stack && <p className="aside-text"><b>Stack:</b> {team.tech_stack}</p>}
        </>}
      </section>

      <section className="aside-box">
        <div className="aside-head"><h3>Features</h3><small className="muted">{team.features.filter((f) => !f.removed).length}</small></div>
        <CounsellorFeatures team={team} setTeam={setTeam} />
      </section>
    </aside>
  )
}

function EditDetails({ team, setTeam, done }) {
  const [f, setF] = useState({ title: team.title, description: team.description, tech_stack: team.tech_stack || '',
    college: team.college, degree: team.degree || '', department: team.department, guide: team.guide })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault()
    try {
      setTeam(await counsellor.editTeam(team.id, f))
      done()
    } catch (x) {
      setErr(x.message)
    }
  }
  return (
    <form className="aside-form" onSubmit={save}>
      <label>Title<input value={f.title} onChange={set('title')} required minLength={3} /></label>
      <label>Description<textarea rows="5" value={f.description} onChange={set('description')} required minLength={10} /></label>
      <label>Tech stack<input value={f.tech_stack} onChange={set('tech_stack')} placeholder="Leave empty to choose automatically" /></label>
      <label>College<input value={f.college} onChange={set('college')} /></label>
      <label>Degree<input value={f.degree} onChange={set('degree')} maxLength={80} /></label>
      <label>Department<input value={f.department} onChange={set('department')} /></label>
      <label>Guide<input value={f.guide} onChange={set('guide')} /></label>
      {err && <div className="error">{err}</div>}
      <button className="btn sm primary">Save</button>
    </form>
  )
}

function CounsellorFeatures({ team, setTeam }) {
  const [text, setText] = useState('')
  const [err, setErr] = useState('')
  const list = team.features
  const save = async (features) => {
    setErr('')
    try {
      setTeam(await counsellor.editTeam(team.id, { features }))
    } catch (x) {
      setErr(x.message)
    }
  }
  const add = (e) => {
    e.preventDefault()
    if (text.trim()) save([...list, { id: '', text: text.trim(), own: false, removed: false }])
    setText('')
  }
  return (
    <>
      <ul className="aside-feats">
        {list.map((f) => (
          <li key={f.id} className={f.removed ? 'removed' : ''}>
            <span>{f.text}{f.own && <em className="opt">team</em>}</span>
            <button className="icon-btn sm" title={f.removed ? 'Restore' : 'Remove'} aria-label={f.removed ? `Restore ${f.text}` : `Remove ${f.text}`}
              onClick={() => save(list.map((x) => (x.id === f.id ? { ...x, removed: !x.removed } : x)))}>
              <Icon name={f.removed ? 'undo' : 'x'} size={15} />
            </button>
          </li>
        ))}
      </ul>
      <form className="feat-add compact" onSubmit={add}>
        <input value={text} maxLength={200} onChange={(e) => setText(e.target.value)} placeholder="Add a feature" aria-label="Add a feature" />
        <button className="btn sm" disabled={!text.trim()}><Icon name="plus" size={15} /></button>
      </form>
      {err && <div className="error">{err}</div>}
    </>
  )
}
