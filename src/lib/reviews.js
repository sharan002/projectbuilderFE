// What a team sends and receives in each review (mirrors backend/app/portal/stages.py).
export const REVIEWS = [
  { key: 'zeroth', label: 'Zeroth Review', short: 'Zeroth',
    send: ['your college’s PPT template'], get: ['the presentation in your template'] },
  { key: 'first', label: 'First Review', short: 'First',
    send: ['PPT template', 'report template (optional)'], get: ['the presentation', 'a report (optional)'] },
  { key: 'second', label: 'Second Review', short: 'Second',
    send: ['your feature list'], get: ['the presentation', 'the complete project (ZIP)', 'a report (optional)'] },
  { key: 'third', label: 'Third Review', short: 'Third',
    send: ['any new features'], get: ['the presentation', 'the final project (ZIP)', 'a report (optional)'] },
]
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
