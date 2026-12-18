// What a team sends and receives in each review (mirrors backend/app/portal/stages.py).
export const REVIEWS = [
  { key: 'zeroth', label: 'Zeroth Review', short: 'Zeroth',
    send: ['your college’s PPT template'], get: ['the presentation in your template'] },
  { key: 'first', label: 'First Review', short: 'First',
    send: ['PPT template', 'report template (optional)'], get: ['the presentation', 'a report (optional)'] },
  { key: 'second', label: 'Second Review', short: 'Second',
    send: ['your feature list'], get: ['the presentation', 'the complete project (ZIP)', 'a report (optional)'] },
  { key: 'third', label: 'Modifications', short: 'Mods',
    send: ['the features to add or remove, and a note (as many times as you need)'],
    get: ['the updated project (ZIP) after your counsellor approves each request', 'an updated presentation and report (optional)'] },
]

// The Modifications stage (stored as "third"): requests the team sends after the Second Review.
export const MOD_KEY = 'third'
export function modStatus(r) {
  if (!r) return ''
  if (r.status === 'submitted') return r.request_status === 'accepted' ? 'Approved · updating' : 'Waiting for approval'
  if (r.status === 'returned') return 'Changes requested'
  if (r.status === 'approved') return (r.preparing || []).length ? 'Approved · preparing files' : 'Released'
  return r.unlocked ? 'Optional' : 'Locked'
}
/** Short status for narrow places (the portal's sidebar). */
export function modShort(r) {
  if (!r) return ''
  if (r.status === 'submitted') return 'Sent'
  if (r.status === 'returned') return 'Changes'
  if (r.status === 'approved') return (r.preparing || []).length ? 'Preparing' : 'Released'
  return r.unlocked ? 'Optional' : 'Locked'
}
export const statusText = (key, r) => (key === MOD_KEY ? modStatus(r) : STATUS_TEXT[r?.status || 'open'])
export const REVIEW = Object.fromEntries(REVIEWS.map((r) => [r.key, r]))

export const listText = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1])

export const STATUS_TEXT = {
  open: 'To do',
  submitted: 'Waiting for approval',
  returned: 'Changes requested',
  approved: 'Approved',
}

export const OUTPUT_LABEL = { ppt: 'Presentation', report: 'Report', zip: 'Project ZIP' }

export const slugify = (d) => String(d).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
