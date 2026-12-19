const BASE = '/api'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

const FIELD_NAMES = { phone: 'Phone number', college: 'College', name: 'Name', roll: 'Roll number', title: 'Title',
  description: 'Description', password: 'Password', username: 'Username', domain: 'Domain' }

async function request(method, path, body, { form, headers } = {}) {
  const res = await fetch(BASE + path, {
    method,
    credentials: 'same-origin',
    headers: { ...(body !== undefined && !form ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: form || (body !== undefined ? JSON.stringify(body) : undefined),
  })
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    let msg = data?.detail ?? `Request failed (${res.status})`
    if (Array.isArray(msg)) {
      msg = msg.map((d) => {
        const field = d.loc?.slice(-1)[0]
        return `${FIELD_NAMES[field] || field}: ${d.msg.replace(/^Value error, /, '')}`
      }).join(' · ')
    }
    if (res.status === 401) {
      const role = path.startsWith('/student') ? 'student' : 'counsellor'
      window.dispatchEvent(new CustomEvent('auth-expired', { detail: { role } }))
    }
    throw new ApiError(msg, res.status)
  }
  return data
}

const upload = (path, file) => {
  const form = new FormData()
  form.append('file', file)
  return request('POST', path, undefined, { form })
}

/** A random id for this browser, kept in localStorage: project suggestions are counted per browser
 *  (students of one college share an IP address). */
let memoryClientId = ''
function clientId() {
  const ok = (v) => /^[A-Za-z0-9-]{16,64}$/.test(v || '')
  try {
    const saved = localStorage.getItem('pr_client')
    if (ok(saved)) return saved
  } catch { /* storage blocked: fall back to an id for this page only */ }
  if (!ok(memoryClientId)) {
    memoryClientId = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('')
  }
  try {
    localStorage.setItem('pr_client', memoryClientId)
  } catch { /* ignore */ }
  return memoryClientId
}
const asClient = () => ({ headers: { 'X-Client-Id': clientId() } })

/** Student portal (team signed in with its phone number). */
export const student = {
  catalog: () => request('GET', '/catalog'),
  /** Project ideas from any of { domain, degree, department, description, interests } (a domain, department or
   *  description is needed), plus exclude: [titles already shown]
   *  -> { ideas: [{ title, intro, domain }], used, limit, reset_at }. A browser gets `limit` ideas per window. */
  projectIdeas: (body) => request('POST', '/catalog/ideas', body, asClient()),
  /** How many suggestions this browser has seen -> { used, limit, reset_at (null when no window is open) } */
  ideasQuota: () => request('GET', '/catalog/ideas/quota', undefined, asClient()),
  /** -> { max_papers, max_upload_mb } for base papers attached while registering */
  limits: () => request('GET', '/catalog/limits'),
  /** Feature ideas for the signed-in team's project -> { suggestions: [text] } */
  featureIdeas: (refresh = false) => request('GET', `/student/me/feature-suggestions${refresh ? '?refresh=true' : ''}`),
  register: (body) => request('POST', '/student/register', body),
  login: (phone) => request('POST', '/student/login', { phone }),
  logout: () => request('POST', '/student/logout'),
  me: () => request('GET', '/student/me'),
  editProject: (body) => request('PATCH', '/student/me/project', body),
  confirm: () => request('POST', '/student/me/confirm'),
  saveFeatures: (features) => request('PUT', '/student/me/features', { features }),
  uploadPaper: (file) => upload('/student/me/papers', file),
  deletePaper: (id) => request('DELETE', `/student/me/papers/${id}`),
  paperUrl: (id) => `${BASE}/student/me/papers/${id}`,
  uploadReviewFile: (key, slot, file) => upload(`/student/me/reviews/${key}/upload/${slot}`, file),
  removeReviewFile: (key, slot) => request('DELETE', `/student/me/reviews/${key}/upload/${slot}`),
  updateReview: (key, body) => request('PATCH', `/student/me/reviews/${key}`, body),
  submitReview: (key) => request('POST', `/student/me/reviews/${key}/submit`),
  fileUrl: (key, slot) => `${BASE}/student/me/reviews/${key}/files/${slot}`,
  /** After a modification was released: start another request. */
  newModification: () => request('POST', '/student/me/modifications/new'),
  /** Project assistant: messages = [{ role: 'user' | 'assistant', content }] ending with the question -> { reply } */
  askAssistant: (messages) => request('POST', '/student/me/assistant', { messages }),
  historyFileUrl: (n, slot) => `${BASE}/student/me/modifications/${n}/files/${slot}`,
}

/** Counsellor area: sign-in, catalogue, teams and reviews. */
export const counsellor = {
  me: () => request('GET', '/auth/counsellor/me'),
  setup: (body) => request('POST', '/auth/counsellor/setup', body),
  login: (body) => request('POST', '/auth/counsellor/login', body),
  logout: () => request('POST', '/auth/counsellor/logout'),
  accounts: () => request('GET', '/counsellor/accounts'),
  addAccount: (body) => request('POST', '/counsellor/accounts', body),
  deleteAccount: (u) => request('DELETE', `/counsellor/accounts/${encodeURIComponent(u)}`),
  catalog: () => request('GET', '/counsellor/catalog'),
  createEntry: (body) => request('POST', '/counsellor/catalog', body),
  updateEntry: (id, body) => request('PUT', `/counsellor/catalog/${id}`, body),
  deleteEntry: (id) => request('DELETE', `/counsellor/catalog/${id}`),
  suggestEntry: (projectId) => request('GET', `/counsellor/catalog-suggestion?project_id=${encodeURIComponent(projectId)}`),
  builderProjects: () => request('GET', '/counsellor/builder-projects'),
  teams: () => request('GET', '/counsellor/teams'),
  team: (id) => request('GET', `/counsellor/teams/${id}`),
  editTeam: (id, body) => request('PATCH', `/counsellor/teams/${id}`, body),
  deleteTeam: (id) => request('DELETE', `/counsellor/teams/${id}`),
  generate: (id, key, what, instructions) =>
    request('POST', `/counsellor/teams/${id}/reviews/${key}/generate/${what}`, { instructions }),
  projectPlan: (id, key) => request('GET', `/counsellor/teams/${id}/reviews/${key}/project`),
  runProject: (id, key, instruction) => request('POST', `/counsellor/teams/${id}/reviews/${key}/project`, { instruction }),
  linkProject: (id, key) => request('POST', `/counsellor/teams/${id}/reviews/${key}/link-project`),
  attachVersion: (id, key, version) =>
    request('POST', `/counsellor/teams/${id}/reviews/${key}/attach-version`, { version: version ?? null }),
  uploadOutput: (id, key, what, file) => upload(`/counsellor/teams/${id}/reviews/${key}/upload/${what}`, file),
  removeOutput: (id, key, what) => request('DELETE', `/counsellor/teams/${id}/reviews/${key}/outputs/${what}`),
  approve: (id, key, note) => request('POST', `/counsellor/teams/${id}/reviews/${key}/approve`, { note }),
  returnReview: (id, key, note) => request('POST', `/counsellor/teams/${id}/reviews/${key}/return`, { note }),
  reopen: (id, key) => request('POST', `/counsellor/teams/${id}/reviews/${key}/reopen`),
  /** Generate again whatever an approved review is missing after a failure. */
  retry: (id, key) => request('POST', `/counsellor/teams/${id}/reviews/${key}/retry`),
  fileUrl: (id, key, slot) => `${BASE}/counsellor/teams/${id}/files/${key}/${slot}`,
  preview: (id, key, slot) => request('GET', `/counsellor/teams/${id}/reviews/${key}/preview/${slot}`),
  paperUrl: (id, pid) => `${BASE}/counsellor/teams/${id}/papers/${pid}`,
  /** Accept the team's modification request (the project can then be rebuilt for it). */
  acceptModification: (id, note) => request('POST', `/counsellor/teams/${id}/modifications/accept`, { note }),
  historyPreview: (id, n, slot) => request('GET', `/counsellor/teams/${id}/modifications/${n}/preview/${slot}`),
  historyFileUrl: (id, n, slot) => `${BASE}/counsellor/teams/${id}/modifications/${n}/files/${slot}`,
}

/** Project builder (counsellors only). */
export const api = {
  config: () => request('GET', '/config'),
  listProjects: () => request('GET', '/projects'),
  createProject: (body) => request('POST', '/projects', body),
  getProject: (id) => request('GET', `/projects/${id}`),
  updateProject: (id, body) => request('PATCH', `/projects/${id}`, body),
  deleteProject: (id) => request('DELETE', `/projects/${id}`),
  listFiles: (id) => request('GET', `/projects/${id}/files`),
  readFile: (id, path) => request('GET', `/projects/${id}/file?path=${encodeURIComponent(path)}`),
  writeFile: (id, path, content) => request('PUT', `/projects/${id}/file`, { path, content }),
  deleteFile: (id, path) => request('DELETE', `/projects/${id}/file?path=${encodeURIComponent(path)}`),
  messages: (id) => request('GET', `/projects/${id}/messages`),
  runs: (id) => request('GET', `/projects/${id}/runs`),
  /** kind: chat (the AI decides: change or reply) | build | edit | plan | ask. options: { model, effort, web, mcp, approved_plan, attachment_ids } */
  startRun: (id, instruction, kind = 'edit', options = {}) =>
    request('POST', `/projects/${id}/runs`, { instruction, kind, ...options }),
  cancelRun: (runId) => request('POST', `/runs/${runId}/cancel`),
  versions: (id) => request('GET', `/projects/${id}/versions`),
  saveVersion: (id) => request('POST', `/projects/${id}/versions`),
  restoreVersion: (id, v) => request('POST', `/projects/${id}/versions/${v}/restore`),
  versionChanges: (id, v, against) =>
    request('GET', `/projects/${id}/versions/${v}/changes${against != null ? `?against=${against}` : ''}`),
  versionDiff: (id, v, path, against) =>
    request(
      'GET',
      `/projects/${id}/versions/${v}/diff?path=${encodeURIComponent(path)}${against != null ? `&against=${against}` : ''}`,
    ),
  attachments: (id, scope = 'project') => request('GET', `/projects/${id}/attachments?scope=${scope}`),
  uploadAttachment: async (id, file, scope = 'message') => {
    const data_base64 = await fileToBase64(file)
    return request('POST', `/projects/${id}/attachments`, {
      name: file.name,
      media_type: file.type || guessType(file.name),
      data_base64,
      scope,
    })
  },
  deleteAttachment: (aid) => request('DELETE', `/attachments/${aid}`),
  attachmentUrl: (aid) => `${BASE}/attachments/${aid}`,
  downloadUrl: (id) => `${BASE}/projects/${id}/download`,
  versionDownloadUrl: (id, v) => `${BASE}/projects/${id}/versions/${v}/download`,
  eventsUrl: (runId, after = 0) => `${BASE}/runs/${runId}/events?after=${after}`,
}

function guessType(name) {
  const ext = name.split('.').pop().toLowerCase()
  return (
    { md: 'text/markdown', csv: 'text/csv', json: 'application/json', pdf: 'application/pdf', txt: 'text/plain' }[ext] ||
    'text/plain'
  )
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',', 2)[1] || '')
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`))
    reader.readAsDataURL(file)
  })
}

export const ATTACH_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp,application/pdf,.txt,.md,.csv,.json'

/** Subscribe to a run's activity stream. Returns an unsubscribe function. */
export function subscribeRun(runId, onEvent, onEnd) {
  let last = 0
  let closed = false
  let es = null
  const open = () => {
    es = new EventSource(api.eventsUrl(runId, last))
    es.onmessage = (msg) => {
      const ev = JSON.parse(msg.data)
      last = ev.seq
      onEvent(ev)
      if (ev.kind === 'done') {
        closed = true
        es.close()
        onEnd?.()
      }
    }
    es.addEventListener('end', () => {
      closed = true
      es.close()
      onEnd?.()
    })
    es.onerror = () => {
      es.close()
      if (!closed) setTimeout(() => !closed && open(), 1500)
    }
  }
  open()
  return () => {
    closed = true
    es?.close()
  }
}
