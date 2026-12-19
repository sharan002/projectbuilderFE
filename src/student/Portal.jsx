import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { student } from '../api.js'
import { DownloadLink, UploadButton, fmtDate, fmtSize } from '../lib/files.jsx'
import Icon, { Brand } from '../lib/Icons.jsx'
import { MOD_KEY, OUTPUT_LABEL, REVIEW, STATUS_TEXT, modShort, modStatus } from '../lib/reviews.js'

const WHAT = { ppt: 'presentation', report: 'report', zip: 'project' }
const listWhat = (ws) => ws.map((w) => WHAT[w]).join(', ').replace(/, ([^,]*)$/, ' and $1')
import FeaturesEditor from './FeaturesEditor.jsx'
import Assistant from './Assistant.jsx'

const navCls = (extra) => ({ isActive }) => `nav${isActive ? ' active' : ''}${extra ? ' ' + extra : ''}`

function upNext(t) {
  if (!t.confirmed) return { title: 'Confirm your project', hint: 'Check the title and description, then confirm. After that the topic is locked.', to: '/portal/project' }
  for (const st of t.stages) {
    const r = t.reviews[st.key]
    const to = `/portal/review/${st.key}`
    if (r.status === 'approved' && r.preparing?.length) {
      return { title: `${st.label}: approved`, hint: `Your ${listWhat(r.preparing)} ${r.preparing.length > 1 ? 'are' : 'is'} being prepared. ${r.delayed ? 'This is taking a little longer than usual; your counsellor has been notified.' : 'They appear in Downloads automatically.'}`, to: `${to}/downloads` }
    }
    if (st.key === MOD_KEY) {
      if (r.status === 'submitted') return r.request_status === 'accepted'
        ? { title: 'Modification approved', hint: 'Your counsellor approved your request and your project is being updated. The files appear here once they are released.', to }
        : { title: 'Modification request sent', hint: 'Your counsellor will check your request. The project is updated only after they approve it.', to }
      if (r.status === 'returned') return { title: 'Modifications', hint: 'Your counsellor asked for a change to your request. Open it to see the note.', to }
      if (r.status === 'approved') return { title: 'Modification released', hint: 'Your updated files are in Downloads. Need more changes? Send another request.', to }
      return { title: 'All reviews approved', hint: 'Every file is in Downloads. Need changes to your project? Send a modification request.', to }
    }
    if (r.status === 'approved') continue
    if (r.status === 'submitted') return { title: st.label, hint: 'Submitted. Once your counsellor approves it, your files are prepared and appear in Downloads.', to }
    if (r.status === 'returned') return { title: st.label, hint: 'Your counsellor asked for a change. Open the review to see the note.', to }
    return { title: st.label, hint: st.features ? 'Check your features, then submit this review.' : 'Upload your college’s PPT template and submit.', to }
  }
  return { title: 'All reviews approved', hint: 'Every file is in Downloads. All the best for your final review!', to: '/portal/downloads' }
}

export default function Portal({ team, setTeam, onLogout }) {
  const { pathname } = useLocation()
  const [menu, setMenu] = useState(false)
  useEffect(() => setMenu(false), [pathname])
  // pick up approvals while the page is open
  const waitingForFiles = team.stages.some((s) => team.reviews[s.key].preparing?.length > 0)
  useEffect(() => {
    const t = setInterval(() => student.me().then(setTeam).catch(() => {}), waitingForFiles ? 10000 : 30000)
    return () => clearInterval(t)
  }, [setTeam, waitingForFiles])

  const name = team.members[0]?.name || 'Student'
  const next = upNext(team)
  const approved = team.stages.filter((s) => team.reviews[s.key].status === 'approved').length
  const featureTotal = team.features.filter((f) => !f.removed).length
  const firstOpen = team.stages.findIndex((s) => team.reviews[s.key].status !== 'approved')

  return (
    <div className="app">
      <aside className={`side${menu ? ' open' : ''}`}>
        <div className="side-top">
          <Brand />
          <button className="icon-btn menu-btn" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={menu ? 'Close menu' : 'Open menu'}>
            <Icon name={menu ? 'x' : 'menu'} />
          </button>
        </div>
        <nav>
          <NavLink to="/portal/project" className={navCls(team.confirmed && 'is-done')}>
            <Icon name={team.confirmed ? 'lock' : 'folder'} /><span>Project details</span><em>{team.confirmed ? 'Confirmed' : 'To do'}</em>
          </NavLink>
          <NavLink to="/portal/features" className={navCls()}>
            <Icon name="list" /><span>Features</span><em>{featureTotal}</em>
          </NavLink>
          <NavLink to="/portal/downloads" className={navCls(approved && 'is-done')}>
            <Icon name="download" /><span>Downloads</span><em>{approved ? `${approved} ready` : ''}</em>
          </NavLink>
          <div className="lbl">Reviews</div>
          {team.stages.map((st) => {
            const r = team.reviews[st.key]
            return (
              <NavLink key={st.key} to={`/portal/review/${st.key}`} className={navCls(r.status === 'approved' && 'is-done')}>
                <Icon name={r.status === 'approved' ? 'check' : r.unlocked ? 'slides' : 'lock'} />
                <span>{st.label}</span>
                <em className={r.status === 'returned' ? 'warn' : ''}>{st.key === MOD_KEY ? `${modShort(r)}${team.modifications?.count ? ` · ${team.modifications.count}` : ''}` : r.unlocked || r.status !== 'open' ? STATUS_TEXT[r.status] : 'Locked'}</em>
              </NavLink>
            )
          })}
        </nav>
        <div className="who">
          <span className="avatar">{name[0].toUpperCase()}</span>
          <div><b>{name}</b><small>+91 {team.phone}</small></div>
          <button className="icon-btn" onClick={onLogout} title="Sign out" aria-label="Sign out"><Icon name="logout" /></button>
        </div>
      </aside>

      <main className="main">
        <header className="top">
          <div>
            <h1>Vanakkam, {name.split(' ')[0]}</h1>
            <p>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
        </header>

        <section className={`overview${pathname === '/portal/project' ? ' home' : ''}`}>
          <div className="ov-main">
            <small>Up next</small>
            <h2>{next.title}</h2>
            <p>{next.hint}</p>
            {!pathname.startsWith(next.to) && <Link to={next.to} className="btn sm ov-go">Open<Icon name="arrowRight" size={16} /></Link>}
          </div>
          <div className="ov-track" style={{ '--n': team.stages.length }}>
            {team.stages.map((st, i) => {
              const r = team.reviews[st.key]
              const cls = r.status === 'approved' ? 'done' : r.status === 'submitted' ? 'sent' : r.status === 'returned' ? 'cur' : i === firstOpen && team.confirmed ? 'cur' : ''
              const sub = st.key === MOD_KEY ? modStatus(r)
                : r.status === 'approved' ? (r.preparing?.length ? 'Preparing files' : 'Files ready') : r.status === 'submitted' ? 'Waiting for approval' : r.status === 'returned' ? 'Changes requested' : r.unlocked ? 'Submit now' : 'Locked'
              return (
                <Link key={st.key} to={`/portal/review/${st.key}`} className={cls}>
                  <i /><b>{st.label.replace(' Review', '')}</b><small>{sub}</small>
                </Link>
              )
            })}
          </div>
          <details className="facts-box">
            <summary><span>Project info</span><em>{team.title}</em><i className="chev" aria-hidden="true" /></summary>
            <dl className="facts">
              <div><dt>Project</dt><dd>{team.title}</dd></div>
              <div><dt>Domain</dt><dd>{team.domain || '—'}</dd></div>
              <div><dt>Team</dt><dd>{team.members.length} {team.members.length === 1 ? 'member' : 'members'}</dd></div>
              <div><dt>College</dt><dd>{team.college}</dd></div>
              {team.guide && <div><dt>Guide</dt><dd>{team.guide}</dd></div>}
            </dl>
          </details>
        </section>

        <Routes>
          <Route index element={<Navigate to="project" replace />} />
          <Route path="project" element={<ProjectTab team={team} setTeam={setTeam} />} />
          <Route path="features" element={<FeaturesPage team={team} setTeam={setTeam} />} />
          <Route path="downloads" element={<DownloadsTab team={team} />} />
          <Route path="review/:key" element={<ReviewRoute team={team} setTeam={setTeam} />} />
          <Route path="review/:key/:tab" element={<ReviewRoute team={team} setTeam={setTeam} />} />
          <Route path="*" element={<Navigate to="/portal/project" replace />} />
        </Routes>
      </main>
      <Assistant team={team} />
    </div>
  )
}

// ---------------------------------------------------------------- project details

function ProjectTab({ team, setTeam }) {
  const [title, setTitle] = useState(team.title)
  const [desc, setDesc] = useState(team.description)
  const [ask, setAsk] = useState(false)
  const [err, setErr] = useState('')
  const changed = title.trim() !== team.title || desc.trim() !== team.description
  const save = async () => setTeam(await student.editProject({ title: title.trim(), description: desc.trim() }))
  const confirm = async () => {
    setErr('')
    try {
      if (changed) await save()
      setTeam(await student.confirm())
      setAsk(false)
    } catch (x) {
      setErr(x.message)
    }
  }
  return (
    <div className="pane">
      <div className="pane-head">
        <div>
          <h2>Project details</h2>
          {team.confirmed && <p className="muted lead-in">Confirmed on {fmtDate(team.confirmed_at)}. The topic can no longer be changed; ask your counsellor if it must.</p>}
        </div>
        <span className={`status ${team.confirmed ? 'ok' : 'warn'}`}>{team.confirmed ? 'Topic confirmed' : 'Not confirmed yet'}</span>
      </div>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); setAsk(true) }}>
        <div><label htmlFor="p-title">Title</label>
          <input id="p-title" required minLength={3} disabled={team.confirmed} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div><label htmlFor="p-desc">Description</label>
          <textarea id="p-desc" required minLength={10} rows="6" disabled={team.confirmed} value={desc} onChange={(e) => setDesc(e.target.value)}
            placeholder="The problem, how you plan to solve it, and what you expect to deliver." /></div>
        {team.tech_stack && <p className="muted small-text"><b>Stack:</b> {team.tech_stack}</p>}
        {err && <div className="error">{err}</div>}
        {!team.confirmed && !ask && (
          <div className="row-gap">
            <button className="btn primary">Confirm topic</button>
            {changed && <button type="button" className="btn" onClick={() => save().catch((x) => setErr(x.message))}>Save changes</button>}
          </div>
        )}
        {ask && (
          <div className="confirm-box">
            <p><b>Confirm “{title.trim()}”?</b> After confirming, the title and description are locked for all reviews.</p>
            <div className="row-gap">
              <button type="button" className="btn primary" onClick={confirm}>Yes, confirm topic</button>
              <button type="button" className="btn" onClick={() => setAsk(false)}>Not yet</button>
            </div>
          </div>
        )}
      </form>

      <h3 className="sub">Team</h3>
      <div className="table-wrap">
        <table>
          <thead><tr><th>#</th><th>Name</th><th>Roll number</th></tr></thead>
          <tbody>{team.members.map((m, i) => (
            <tr key={i}><td className="num">{i + 1}</td><td>{m.name}{i === 0 && <span className="muted"> · lead</span>}</td><td>{m.roll}</td></tr>
          ))}</tbody>
        </table>
      </div>
      <dl className="facts plain">
        <div><dt>College</dt><dd>{team.college}</dd></div>
        <div><dt>Degree</dt><dd>{team.degree || '—'}</dd></div>
        <div><dt>Department</dt><dd>{team.department || '—'}</dd></div>
        <div><dt>Guide</dt><dd>{team.guide || '—'}</dd></div>
      </dl>

      <Papers team={team} setTeam={setTeam} />
    </div>
  )
}

function Papers({ team, setTeam }) {
  const [err, setErr] = useState('')
  return (
    <>
      <h3 className="sub">Base papers</h3>
      <p className="muted feat-note">Upload the reference papers (PDF) your department asked for{team.base_papers ? ` (${team.base_papers})` : ''}. They are used for your literature survey and references.</p>
      {team.papers.map((p) => (
        <div className="slot has" key={p.id}>
          <div className="ic"><Icon name="file" /></div>
          <div><b>{p.name}</b><small>{fmtSize(p.size)} · uploaded {fmtDate(p.at)}</small></div>
          <div className="acts">
            <DownloadLink href={student.paperUrl(p.id)} label="Open" />
            <button className="btn sm" onClick={() => student.deletePaper(p.id).then(setTeam).catch((x) => setErr(x.message))}><Icon name="trash" size={16} />Remove</button>
          </div>
        </div>
      ))}
      <div className="slot-add">
        <UploadButton accept=".pdf,application/pdf" label="Upload a base paper (PDF)" has={team.papers.length > 0}
          onPick={async (f) => setTeam(await student.uploadPaper(f))} />
      </div>
      {err && <div className="error">{err}</div>}
    </>
  )
}

// ---------------------------------------------------------------- features

function FeaturesPage({ team, setTeam }) {
  return (
    <div className="pane">
      <div className="pane-head">
        <div>
          <h2>Project features</h2>
          <p className="muted lead-in">{team.title}</p>
        </div>
        <span className={`status ${team.features_editable ? '' : 'ok'}`}>{team.features_editable ? 'Editable' : 'Locked for this review'}</span>
      </div>
      <FeaturesEditor team={team} setTeam={setTeam} />
    </div>
  )
}

// ---------------------------------------------------------------- downloads

function DownloadsTab({ team }) {
  return (
    <div className="pane">
      <div className="pane-head">
        <div>
          <h2>Downloads</h2>
          <p className="muted lead-in">Files appear here after your counsellor approves each review.</p>
        </div>
      </div>
      <ul className="dl-list">
        {team.stages.map((st) => {
          const r = team.reviews[st.key]
          const outs = Object.entries(r.outputs || {})
          return (
            <li key={st.key} className={outs.length ? 'ready' : ''}>
              <div>
                <b>{st.label}</b>
                <small>{outs.length || r.preparing?.length
                  ? [outs.map(([w, f]) => `${OUTPUT_LABEL[w]}, ${fmtSize(f.size)}`).join(' · '),
                    r.preparing?.length ? `${listWhat(r.preparing)} being prepared` : '', `approved ${fmtDate(r.approved_at)}`].filter(Boolean).join(' · ')
                  : st.key === MOD_KEY ? (r.status === 'open' ? (r.unlocked ? 'No modification request open · send one when you need changes' : 'Opens after the Second Review') : modStatus(r))
                  : STATUS_TEXT[r.status] + (r.status === 'open' ? (r.unlocked ? ' · submit the review first' : ' · locked') : '')}</small>
              </div>
              <div className="acts">
                {outs.map(([w]) => <DownloadLink key={w} href={student.fileUrl(st.key, w)} label={OUTPUT_LABEL[w]} primary={w === 'ppt'} />)}
                {!outs.length && <Link to={`/portal/review/${st.key}`} className="btn sm">View review</Link>}
              </div>
            </li>
          )
        })}
      </ul>
      {team.modifications?.history?.length > 0 && <>
        <h3 className="sub">Earlier modifications</h3>
        <ModHistory team={team} />
      </>}
    </div>
  )
}

function ModHistory({ team }) {
  return (
    <ul className="dl-list">
      {[...team.modifications.history].reverse().map((h) => {
        const outs = Object.entries(h.outputs || {})
        return (
          <li key={h.n} className={outs.length ? 'ready' : ''}>
            <div>
              <b>Modification request #{h.n}</b>
              <small>{[h.requested_at && `sent ${fmtDate(h.requested_at)}`, h.approved_at && `released ${fmtDate(h.approved_at)}`,
                h.added?.length && `added: ${h.added.join(', ')}`, h.removed?.length && `removed: ${h.removed.join(', ')}`].filter(Boolean).join(' · ')}</small>
              {h.note && <small>“{h.note}”</small>}
            </div>
            <div className="acts">
              {outs.map(([w]) => <DownloadLink key={w} href={student.historyFileUrl(h.n, w)} label={OUTPUT_LABEL[w]} primary={w === 'zip'} />)}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

// ---------------------------------------------------------------- one review

function ReviewRoute({ team, setTeam }) {
  const { key, tab = 'submit' } = useParams()
  const i = team.stages.findIndex((s) => s.key === key)
  if (i < 0) return <Navigate to="/portal/project" replace />
  const stage = team.stages[i]
  const tabs = ['submit', ...(stage.features ? ['features'] : []), 'downloads']
  if (!tabs.includes(tab)) return <Navigate to={`/portal/review/${key}`} replace />
  return <ReviewTab key={key} team={team} setTeam={setTeam} stage={stage} prev={team.stages[i - 1]} next={team.stages[i + 1]} tab={tab} />
}

function TemplateSlot({ label, hint, accept, file, inherited, editable, onUpload, onRemove, href }) {
  return (
    <div className={`slot${file || inherited ? ' has' : ''}`}>
      <div className="ic"><Icon name={file || inherited ? 'check' : 'file'} /></div>
      <div>
        <b>{label}</b>
        <small>{file ? `${file.name} · ${fmtSize(file.size)} · uploaded ${fmtDate(file.at)}`
          : inherited ? `Using the template you uploaded for the ${inherited}. Upload another one if this review needs a different template.` : hint}</small>
      </div>
      <div className="acts">
        {file && <DownloadLink href={href} />}
        {editable && <UploadButton accept={accept} has={!!file} onPick={onUpload} primary={!file && !inherited} />}
        {editable && file && onRemove && <button className="btn sm" onClick={onRemove} aria-label={`Remove ${label}`}><Icon name="x" size={16} /></button>}
      </div>
    </div>
  )
}

function ReviewTab({ team, setTeam, stage, prev, next, tab }) {
  const r = team.reviews[stage.key]
  const [note, setNote] = useState(r.student_note || '')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const act = async (fn) => {
    setErr('')
    setBusy(true)
    try {
      setTeam(await fn())
    } catch (x) {
      setErr(x.message)
    } finally {
      setBusy(false)
    }
  }
  const base = `/portal/review/${stage.key}`
  const tabCls = ({ isActive }) => `tab${isActive ? ' active' : ''}`
  const outs = Object.entries(r.outputs || {})
  const isMod = stage.key === MOD_KEY
  const pill = isMod
    ? [{ approved: 'ok', returned: 'warn', submitted: r.request_status === 'accepted' ? 'ok' : '' }[r.status] || '', modStatus(r)]
    : { open: ['warn', r.unlocked ? 'To do' : 'Locked'], submitted: ['', 'Waiting for approval'], returned: ['warn', 'Changes requested'], approved: ['ok', 'Approved'] }[r.status]
  const info = REVIEW[stage.key]
  const hasTemplate = !!(r.template || r.template_from)
  const mods = team.modifications || { count: 0, history: [] }
  const pendingChange = isMod && ((r.pending_added || []).length > 0 || (r.pending_removed || []).length > 0)
  const canSend = isMod ? (pendingChange || note.trim().length >= 5) : hasTemplate

  const submit = async () => {
    if (note !== (r.student_note || '')) await student.updateReview(stage.key, { student_note: note })
    return student.submitReview(stage.key)
  }

  return (
    <div className="pane">
      <Link to={prev ? `/portal/review/${prev.key}` : '/portal/project'} className="back"><Icon name="arrowLeft" size={16} />{prev ? prev.label : 'Project details'}</Link>
      <div className="pane-head">
        <div>
          <h2>{stage.label}</h2>
          <p className="muted lead-in">{isMod
            ? 'Need changes after your Second Review? Add or remove features and describe what you need. Your counsellor approves each request before your project is rebuilt; the updated files appear in Downloads after release.'
            : `You send ${info.send.join(', ')}. You get ${info.get.join(', ')}, after your counsellor approves.`}</p>
          {isMod && <p className="muted small-text">Modification requests sent: <b>{mods.count}</b>{mods.history?.length ? ` · released: ${mods.history.length}` : ''}</p>}
        </div>
        <span className={`status ${pill[0]}`}>{pill[1]}</span>
      </div>

      {!r.unlocked && r.status === 'open' ? (
        <div className="locked">
          <div className="ic"><Icon name="lock" /></div>
          <h3>This review is locked</h3>
          <p>{r.locked_reason}</p>
          <Link className="btn" to={team.confirmed && prev ? `/portal/review/${prev.key}` : '/portal/project'}>
            {team.confirmed && prev ? `Go to ${prev.label}` : 'Confirm your project'}
          </Link>
        </div>
      ) : <>
        <nav className="tabs" aria-label={`${stage.label} sections`}>
          <NavLink end to={base} className={tabCls}>Submission</NavLink>
          {stage.features && <NavLink to={`${base}/features`} className={tabCls}>Features<span className="count">{team.features.filter((f) => !f.removed).length}</span></NavLink>}
          <NavLink to={`${base}/downloads`} className={tabCls}>Downloads{outs.length > 0 && <span className="count ok">{outs.length}<span className="w"> ready</span></span>}</NavLink>
        </nav>

        {tab === 'submit' && <>
          {r.status === 'returned' && r.counsellor_note && (
            <div className="note warn"><b>Your counsellor asked for a change</b><p>{r.counsellor_note}</p></div>
          )}
          {r.status === 'submitted' && !isMod && (
            <div className="note"><b>Submitted {fmtDate(r.submitted_at)}</b><p>Waiting for your counsellor’s approval. Your files are prepared as soon as they approve, and appear in Downloads.</p></div>
          )}
          {r.status === 'submitted' && isMod && (r.request_status === 'accepted' ? (
            <div className="note ok"><b>Request #{r.request_no} approved {fmtDate(r.accepted_at)}</b><p>{r.counsellor_note || 'Your project is being updated. The new files appear in Downloads once they are released.'}</p></div>
          ) : (
            <div className="note"><b>Request #{r.request_no} sent {fmtDate(r.submitted_at)}</b><p>Your counsellor will check the request. Your project is rebuilt only after they approve it.</p></div>
          ))}
          {r.status === 'approved' && (
            <div className="note ok"><b>{isMod ? `Request #${r.request_no} approved` : 'Approved'} {fmtDate(r.approved_at)}</b>
              <p>{r.preparing?.length
                ? `Your ${listWhat(r.preparing)} ${r.preparing.length > 1 ? 'are' : 'is'} being prepared and will appear in Downloads automatically.${r.delayed ? ' It is taking a little longer than usual; your counsellor has been notified.' : ''}`
                : 'Your files are ready in Downloads.'}</p>
              {r.counsellor_note && <p>{r.counsellor_note}</p>}</div>
          )}
          {isMod && r.status === 'approved' && (
            <div className="row-gap">
              <button className="btn primary" disabled={busy || r.preparing?.length > 0} onClick={() => act(() => student.newModification())}>
                <Icon name="plus" size={16} />Request another modification
              </button>
            </div>
          )}
          {isMod && r.status !== 'approved' && (
            <div className="slot">
              <div className="ic"><Icon name="list" /></div>
              <div>
                <b>{r.status === 'submitted' ? 'This request' : 'Changes in this request'}</b>
                {(() => {
                  const add = r.status === 'submitted' ? r.request_added : r.pending_added
                  const rem = r.status === 'submitted' ? r.request_removed : r.pending_removed
                  return (add?.length || rem?.length)
                    ? <small>{[add?.length && `Add: ${add.join(', ')}`, rem?.length && `Remove: ${rem.join(', ')}`].filter(Boolean).join(' · ')}</small>
                    : <small>No feature changes yet. <Link to={`${base}/features`}>Add or remove features</Link>, or describe the change in the note below.</small>
                })()}
              </div>
            </div>
          )}
          <TemplateSlot label="College PPT template" hint="Your college’s letterhead or pre-filled template, as .pptx"
            accept=".pptx" file={r.template} inherited={r.template_from} editable={r.editable}
            href={student.fileUrl(stage.key, 'template')}
            onUpload={async (f) => setTeam(await student.uploadReviewFile(stage.key, 'template', f))}
            onRemove={() => act(() => student.removeReviewFile(stage.key, 'template'))} />
          {stage.report && <>
            <label className="check">
              <input type="checkbox" checked={r.want_report} disabled={!r.editable || busy}
                onChange={(e) => act(() => student.updateReview(stage.key, { want_report: e.target.checked }))} />
              <span>I also want a project report for this review <span className="opt">Optional</span></span>
            </label>
            {r.want_report && (
              <TemplateSlot label="Report template" hint="Your college’s Word template for reports (.docx). Optional: without it we use a standard format."
                accept=".docx" file={r.report_template} editable={r.editable} href={student.fileUrl(stage.key, 'report_template')}
                onUpload={async (f) => setTeam(await student.uploadReviewFile(stage.key, 'report_template', f))}
                onRemove={() => act(() => student.removeReviewFile(stage.key, 'report_template'))} />
            )}
          </>}
          {stage.features && !isMod && (
            <p className="feat-hint">
              {team.features.filter((f) => !f.removed).length} features will go into your project.{' '}
              <Link to={`${base}/features`}>{r.editable ? 'Review or add features' : 'See the features'}</Link>
            </p>
          )}
          <div className="note-field">
            <label htmlFor={`note-${stage.key}`}>{isMod ? 'Describe the modification you need' : 'Note for your counsellor'} <span className="opt">{isMod ? (pendingChange ? 'Optional' : 'Required') : 'Optional'}</span></label>
            <textarea id={`note-${stage.key}`} rows={isMod ? 4 : 3} disabled={!r.editable} value={note} maxLength={3000}
              placeholder={isMod ? 'For example: add an admin page to export reports as Excel, and change the login page colours to the college theme.' : 'Anything your guide asked for in this review, slide count, sections to include…'}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => r.editable && note !== (r.student_note || '') && act(() => student.updateReview(stage.key, { student_note: note }))} />
          </div>
          {err && <div className="error">{err}</div>}
          {r.editable && (
            <div className="row-gap">
              <button className="btn primary" disabled={busy || !canSend} onClick={() => act(submit)}>
                <Icon name="send" size={16} />{isMod ? (r.status === 'returned' ? 'Send request again' : 'Send modification request') : r.status === 'returned' ? 'Submit again' : 'Submit for approval'}
              </button>
              {!hasTemplate && !isMod && <span className="muted small-text">Upload your PPT template first.</span>}
              {isMod && !canSend && <span className="muted small-text">Add or remove a feature, or describe the change you need.</span>}
            </div>
          )}
        </>}

        {tab === 'features' && <FeaturesEditor team={team} setTeam={setTeam} />}

        {tab === 'downloads' && r.preparing?.length > 0 && r.preparing.map((w) => (
          <div className="slot preparing" key={`p-${w}`}>
            <div className="ic"><Icon name="clock" /></div>
            <div><b><span className="spin" />{OUTPUT_LABEL[w]}</b>
              <small>{r.delayed ? 'Taking a little longer than usual. Your counsellor has been notified.' : w === 'zip' ? 'Your project is being built. This can take up to 20 minutes.' : 'Being prepared. It appears here automatically.'}</small></div>
          </div>
        ))}
        {tab === 'downloads' && (
          outs.length || r.preparing?.length ? outs.map(([w, f]) => (
            <div className="slot ready" key={w}>
              <div className="ic"><Icon name="download" /></div>
              <div><b>{f.name}</b><small>{OUTPUT_LABEL[w]} · {fmtSize(f.size)}</small></div>
              <div className="acts"><DownloadLink href={student.fileUrl(stage.key, w)} primary /></div>
            </div>
          )) : (
            <div className="slot">
              <div className="ic"><Icon name="clock" /></div>
              <div><b>Not released yet</b><small>{r.status === 'submitted' ? 'Your counsellor is preparing the files. They appear here after approval.' : 'Submit this review first. Files appear here after your counsellor approves them.'}</small></div>
            </div>
          )
        )}
        {tab === 'downloads' && isMod && mods.history?.length > 0 && <>
          <h3 className="sub">Earlier modifications</h3>
          <ModHistory team={team} />
        </>}
      </>}

      {next && <div className="next"><Link to={`/portal/review/${next.key}`} className="btn">Next: {next.label}<Icon name="arrowRight" size={16} /></Link></div>}
    </div>
  )
}
