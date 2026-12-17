// Friendly names and grouping for content documents in the admin sidebar.
export interface DocInfo { title: string; group: 'Pages' | 'Lists' | 'Site-wide' | 'Settings'; path?: string; help?: string }

export const DOCS: Record<string, DocInfo> = {
  'page:home': { title: 'Home', group: 'Pages', path: '/' },
  'page:about': { title: 'About Us', group: 'Pages', path: '/about.html' },
  'page:services': { title: 'Products & Services', group: 'Pages', path: '/services.html' },
  'page:technology': { title: 'Technology', group: 'Pages', path: '/technology.html' },
  'page:education': { title: 'Education', group: 'Pages', path: '/education.html' },
  'page:cases': { title: 'Gallery', group: 'Pages', path: '/cases.html', help: 'Heading and filter buttons. The cases themselves are under Lists → Case studies.' },
  'page:case-study': { title: 'Case study page layout', group: 'Pages', path: '/case-study.html?case=anterior-veneers', help: 'Headings shared by every case-study page. Each case’s own text is under Lists → Case studies.' },
  'page:faq': { title: 'FAQ', group: 'Pages', path: '/faq.html' },
  'page:contact': { title: 'Contact Us', group: 'Pages', path: '/contact.html' },

  'collection:cases': { title: 'Case studies', group: 'Lists', path: '/cases.html', help: 'Add, edit, reorder or hide case studies. Each gets a page at /case-study.html?case=<id> and appears in the Gallery and on the home page.' },

  'global:header': { title: 'Header & menu', group: 'Site-wide', path: '/' },
  'global:footer': { title: 'Footer', group: 'Site-wide', path: '/' },
  'global:case-form': { title: '“Start a Case” box & form', group: 'Site-wide', path: '/contact.html', help: 'The box near the bottom of most pages: heading, form labels, case types and messages.' },

  'settings:site': { title: 'Lab details', group: 'Settings', path: '/contact.html', help: 'Phone, WhatsApp, email, address, opening hours and social links, used across the whole website. Only admins can change these.' },
}

export function docInfo(key: string): DocInfo {
  return DOCS[key] ?? { title: key.split(':')[1].replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()), group: key.startsWith('settings:') ? 'Settings' : key.startsWith('global:') ? 'Site-wide' : key.startsWith('collection:') ? 'Lists' : 'Pages' }
}

export const GROUP_ORDER: DocInfo['group'][] = ['Pages', 'Lists', 'Site-wide', 'Settings']

/** Sidebar order: the order of DOCS above, unknown documents last. */
export const docOrder = (key: string) => { const i = Object.keys(DOCS).indexOf(key); return i < 0 ? 999 : i }

/** Sidebar group names as the clinic team sees them. */
export const GROUP_LABEL: Record<string, string> = { Pages: 'Website pages', Lists: 'Case studies', 'Site-wide': 'On every page', Settings: 'Lab details' }

/** Documents that no longer exist in the site (kept in old databases): never listed. */
export const RETIRED_DOCS = new Set<string>([])
