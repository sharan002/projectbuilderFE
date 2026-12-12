// One line icon per project domain (24px grid, same stroke as Icons.jsx).
const D = {
  'Web Development': <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18" /></>,
  'Artificial Intelligence': <path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8zM19 15v5M16.5 17.5h5" />,
  'Machine Learning': <><circle cx="5" cy="6" r="2" /><circle cx="5" cy="18" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="6" r="2" /><circle cx="19" cy="18" r="2" /><path d="M6.6 7.3l3.8 3.4M6.6 16.7l3.8-3.4M13.6 10.7l3.8-3.4M13.6 13.3l3.8 3.4" /></>,
  'Data Science': <path d="M4 20h16M7 16v-5M12 16V6M17 16V9" />,
  'Internet of Things': <path d="M2 9.5a14.5 14.5 0 0 1 20 0M5 12.8a10 10 0 0 1 14 0M8.2 16a5.5 5.5 0 0 1 7.6 0M12 19.5h.01" />,
  'Cyber Security': <path d="M12 3l7 3v5c0 4.5-3 8-7 10c-4-2-7-5.5-7-10V6zM9 12l2 2 4-4" />,
  'Cloud Computing': <path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5A4.25 4.25 0 0 0 7 18z" />,
  'Blockchain': <><rect x="2" y="9.5" width="5" height="5" rx="1" /><rect x="9.5" y="9.5" width="5" height="5" rx="1" /><rect x="17" y="9.5" width="5" height="5" rx="1" /><path d="M7 12h2.5M14.5 12H17" /></>,
  'Mobile App Development': <><rect x="7" y="2.5" width="10" height="19" rx="2" /><path d="M11 18h2" /></>,
  'Computer Vision': <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>,
  'Natural Language Processing': <path d="M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5" />,
  'Big Data': <><ellipse cx="12" cy="5.5" rx="8" ry="3" /><path d="M4 5.5v13c0 1.7 3.6 3 8 3s8-1.3 8-3v-13M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  'DevOps & Automation': <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.5 4.5L20 16M20 20v-4h-4" />,
  'Software Testing': <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2.5h6V4M8.5 11l1.5 1.5 3.5-3.5M8.5 16.5h7" /></>,
  'Game Development': <path d="M6 8h12a4 4 0 0 1 4 4v1a3.5 3.5 0 0 1-6.3 2.1L14.5 14h-5l-1.2 1.1A3.5 3.5 0 0 1 2 13v-1a4 4 0 0 1 4-4zM7 10.5v3M5.5 12h3M16 11h.01M18 13h.01" />,
  'AR / VR': <path d="M5 7h14a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3h-3.5l-2-2.5h-3L8.5 17H5a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3z" />,
  'Robotics & Embedded': <><rect x="5" y="8" width="14" height="11" rx="2" /><circle cx="12" cy="3.5" r="1" /><path d="M12 4.5V8M9.5 13h.01M14.5 13h.01M2.5 12v3M21.5 12v3" /></>,
  'Database & Enterprise Systems': <><rect x="3" y="4" width="18" height="7" rx="1.5" /><rect x="3" y="13" width="18" height="7" rx="1.5" /><path d="M7 7.5h.01M7 16.5h.01" /></>,
  'Healthcare & FinTech': <path d="M3 12h4l2-4.5 3 9 2-4.5h7" />,
  'UI/UX & Design Systems': <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M9 9v11" /></>,
  own: <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />,
}

export default function DomainIcon({ domain, size = 22 }) {
  return (
    <span className="d-ico">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{D[domain] || D[Object.keys(D).find((k) => k.toLowerCase() === String(domain || '').toLowerCase())] || D.own}</svg>
    </span>
  )
}

// Domains with a ready-made icon; counsellors pick one of these (or type a new one) for a catalogue entry.
export const KNOWN_DOMAINS = Object.keys(D).filter((k) => k !== 'own')
