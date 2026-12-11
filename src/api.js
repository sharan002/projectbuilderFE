const BASE = '/api'

async function request(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    let msg = data?.detail ?? `Request failed (${res.status})`
    if (Array.isArray(msg)) msg = msg.map((d) => `${d.loc?.slice(-1)[0]}: ${d.msg}`).join(', ')
    throw new Error(msg)
  }
  return data
}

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
