// Plain-English names for the sections and fields the editors see.
// Anything not listed falls back to a readable version of the field name.

export interface SectionInfo { title: string; help?: string }

/** Section names shared by most pages. */
const SECTIONS: Record<string, SectionInfo> = {
  hero: { title: 'Top banner', help: 'The heading and text at the top of the page.' },
  seo: { title: 'Google search result', help: 'The title and short description Google shows for this page. Visitors don’t see this on the page.' },
  experiences: { title: 'Photo strip', help: 'The heading and row of patient photos near the bottom of this page.' },
  gallery: { title: 'Photo strip', help: 'The heading and row of photos near the bottom of the page.' },
  cta: { title: 'Booking box', help: 'The box that invites visitors to book an appointment.' },
  coreValues: { title: 'Our values' },
  notFound: { title: '“Page not found” message', help: 'Shown if someone opens an address that doesn’t exist.' },
}

/** Page-specific section names (these win over the shared ones). */
const PAGE_SECTIONS: Record<string, Record<string, SectionInfo>> = {
  'page:home': {
    hero: { title: 'Top banner (video & headline)', help: 'The full-screen video at the top of the home page, with the big heading over it.' },
    stats: { title: 'Numbers bar', help: 'The four numbers under the banner (600+ partner clinics…).' },
    purpose: { title: 'Our purpose + vision & mission cards' },
    technology: { title: 'Digital dentistry cards' },
    featuredCases: { title: 'Featured cases', help: 'The four large case photos. “Case id” opens that case study (Lists → Case studies).' },
    services: { title: 'Our services cards' },
    workflow: { title: 'Digital workflow (5 steps)' },
    whyChoose: { title: 'Why choose us: the promise', help: 'The dark section with the promise, the quote and the numbered list.' },
    benefits: { title: 'Get the best from every case' },
    partners: { title: 'Partner logos', help: 'The moving row of brand logos.' },
    gallery: { title: 'Featured work (moving photo strip)', help: 'The photos come from Lists → Case studies.' },
    testimonials: { title: 'Doctor stories (reviews slider)' },
    showCaseForm: { title: 'Show the “Start a Case” box' },
  },
  'page:about': {
    hero: { title: 'Top banner' },
    story: { title: 'Our story (photo & text)' },
    visionMission: { title: 'Vision & mission' },
    principles: { title: 'Seven principles cards' },
    showCaseForm: { title: 'Show the “Start a Case” box' },
  },
  'page:services': { items: { title: 'Service categories', help: 'Each row with a photo, a heading, a text and a bullet list. Add, reorder or hide rows.' } },
  'page:technology': {
    showcase: { title: 'Technology rows (photo & text)' },
    stack: { title: 'The full stack cards' },
    process: { title: 'Digital workflow (5 steps)' },
    qualityControl: { title: 'Quality control (3 checkpoints)' },
    guidance: { title: 'Guidance & support + buttons' },
  },
  'page:education': {
    steps: { title: 'How to submit a case (steps)' },
    include: { title: 'What to include (lists)' },
    guidance: { title: 'Guidance & support + buttons' },
  },
  'page:cases': { filters: { title: 'Filter buttons', help: '“Category” must match a case study’s category (Lists → Case studies).' }, allFilter: { title: '“All” filter button' } },
  'page:faq': { groups: { title: 'Questions & answers', help: 'Groups of questions (e.g. “Submitting Cases”). Add, reorder or hide groups and questions.' } },
  'page:contact': { mapNoteTitle: { title: 'Map box heading' }, mapNoteHtml: { title: 'Map box address' }, directionsButton: { title: 'Directions button' } },
  'global:case-form': { messages: { title: 'Messages after sending', help: 'Shown under the form while sending, after success, or when something goes wrong.' } },
  'settings:site': { socials: { title: 'Social media links', help: 'Leave a link empty to show the icon without a link.' } },
}

export function sectionInfo(docKey: string, key: string): SectionInfo {
  return PAGE_SECTIONS[docKey]?.[key] ?? SECTIONS[key] ?? { title: humanizeKey(key) }
}

/** Fields an editor never needs (screen-reader text and similar). They keep their value but aren’t shown. */
export const HIDDEN_FIELDS = new Set(['_note', 'aria', 'mapsAria', 'iframeTitle', 'openMenuLabel', 'instagramLabel', 'buttonAria', 'lang'])

/** Field names used everywhere. */
const FIELDS: Record<string, string> = {
  title: 'Heading',
  titleHtml: 'Heading',
  textHtml: 'Text',
  kicker: 'Small line above the heading',
  iconImage: 'Icon',
  buttonLink: 'Button link',
  linkHref: 'Link address',
  showCaseForm: 'Show the “Start a Case” box at the bottom',
  seo: 'Google search result',
  subtitle: 'Text under the heading',
  heading: 'Heading',
  description: 'Text',
  shortDescription: 'Short description',
  text: 'Text',
  intro: 'Intro text',
  outro: 'Closing text',
  closing: 'Closing text',
  tagline: 'Small line above the heading',
  eyebrow: 'Small line above the heading',
  badge: 'Small label above the heading',
  badges: 'Small labels',
  pills: 'Small labels',
  highlight: 'Highlighted sentence',
  paragraphs: 'Paragraphs',
  points: 'Bullet points',
  button: 'Button text',
  buttonText: 'Button text',
  learnMore: '“Learn more” button',
  viewAll: '“View all” button',
  viewDetails: '“View details” button',
  viewProfile: '“View profile” button',
  requestAppointment: '“Request appointment” button',
  callUs: '“Call us” button',
  contactNow: '“Contact now” button',
  submit: 'Send button',
  sending: 'Send button while sending',
  back: '“Back” link',
  image: 'Photo',
  images: 'Photos',
  imageAlt: 'Photo description (for blind visitors)',
  alt: 'Photo description (for blind visitors)',
  video: 'Video',
  name: 'Name',
  author: 'Patient name',
  quote: 'Quote',
  question: 'Question',
  answer: 'Answer',
  label: 'Label',
  link: 'Link',
  href: 'Link',
  items: 'Items',
  cards: 'Cards',
  features: 'Feature cards',
  steps: 'Steps',
  hidden: 'Hide from website',
  logo: 'Logo',
  largeLogo: 'Show logo bigger',
  icon: 'Icon',
  bgColor: 'Card colour',
  note: 'Small note',
  phone: 'Phone number',
  whatsapp: 'WhatsApp number',
  email: 'Email',
  address: 'Address',
  mapsLink: 'Google Maps link',
  instagramUrl: 'Instagram link',
  facebookUrl: 'Facebook link',
  xUrl: 'X (Twitter) link',
  linkedinUrl: 'LinkedIn link',
  breadcrumbHome: 'Small link: “Home”',
  breadcrumbServices: 'Small link: “Services”',
  breadcrumbMiddle: 'Small link: middle part',
  breadcrumbMore: 'Small link: “More”',
  breadcrumbCurrent: 'Small link: this page',
  successTitle: 'After sending: heading',
  successText: 'After sending: text',
  successMessage: 'After sending: text',
  errorSend: 'Error: sending failed',
  errorNetwork: 'Error: no internet',
  defaultTitle: 'Heading',
  defaultDescription: 'Text',
  defaultButton: 'Button text',
  defaultIntro: 'Text',
  beforeImage: '“Before” photo',
  afterImage: '“After” photo',
  beforeLabel: '“Before” label',
  afterLabel: '“After” label',
  beforeAlt: '“Before” photo description',
  afterAlt: '“After” photo description',
  missionTitle: 'Mission heading',
  missionText: 'Mission text',
  visionTitle: 'Vision heading',
  visionText: 'Vision text',
  cardTitle: 'Photo card heading',
  cardText: 'Photo card text',
  hours: 'Opening hours',
  phoneLabel: 'Word before the phone number',
  emailLabel: 'Email box label',
  websiteLabel: 'Word before the website',
  websiteText: 'Website (as shown)',
  websiteUrl: 'Website link',
  clinicName: 'Clinic name',
  effectiveLabel: 'Word before the date',
  effectiveDate: 'Date the policy started',
  updateNote: 'Note about updates',
  subsections: 'Sub-sections',
  lookingForTitle: '“Who we’re looking for” heading',
  lookingForText: '“Who we’re looking for” text',
  license: 'Licence number',
  copyright: 'Copyright line',
  prefillMessage: 'Message already typed when WhatsApp opens',
  handle: 'Instagram name (as shown)',
  titleSuffix: 'Added after every page title',
  searchPlaceholder: 'Search box hint',
  allSpecialties: 'Filter: “All specialties”',
  foundBefore: 'Results line: word before the number',
  foundAfter: 'Results line: word after the number',
  noResults: 'Message when nothing is found',
  clearFilters: '“Clear filters” button',
}

/** Labels for one section (or list inside it) of one page, keyed "docKey.section[.list]". */
const PAGE_FIELDS: Record<string, Record<string, string>> = {
  'collection:cases.': { items: 'Case studies' },
  'collection:cases.items': {
    id: 'Page address (case id, used in links)', title: 'Case title', category: 'Category (used by the gallery filter, e.g. fixed)',
    categoryLabel: 'Category name shown', image: 'Photo', restoration: 'Restoration', material: 'Material', workflow: 'Workflow',
    turnaround: 'Turnaround', shade: 'Shade', challenge: 'The challenge (clinical brief)', solution: 'Our approach (laboratory solution)',
  },
  'page:home.hero': { titleHtml: 'Big heading', video: 'Background video', posterImage: 'Photo shown while the video loads', intro: 'Small line above the heading', scrollLabel: '“Scroll” label' },
  'page:home.featuredCases': { caseId: 'Opens this case study (case id)' },
  'page:home.services': { titleItalic: 'Second word (in italics)', badge: 'Small badge (e.g. Most Requested)' },
  'page:home.testimonials': { initial: 'Letter in the circle', place: 'Clinic & city' },
  'page:home.partners': { logo: 'Logo', logos: 'Logos' },
  'settings:site': { mapQuery: 'Address searched on Google Maps', siteName: 'Lab name', phone: 'Landline number', whatsapp: 'WhatsApp number', hours: 'Opening hours' },
  'global:header': { orderButton: '“Order Now” button', menuButton: 'Mobile menu button', closeButton: 'Mobile menu close button', whatsappButtonLabel: 'WhatsApp button (for screen readers)', links: 'Menu links' },
}

export function fieldLabel(docKey: string, key: string, section = ''): string {
  const own = PAGE_FIELDS[docKey + '.' + section]?.[key]
  if (own) return own
  if (key === 'title' && section === 'seo') return 'Title on Google'
  if (key === 'description' && section === 'seo') return 'Description on Google'
  return FIELDS[key] ?? humanizeKey(key)
}

/** Text containing {name}-style words: these are filled in automatically. */
export const hasPlaceholder = (s: string) => /\{[a-zA-Z]+\}/.test(s)

export function humanizeKey(key: string): string {
  return key
    .replace(/Html$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase())
}

/**
 * Lists on pages match a fixed design (two photos, four cards…): editors change each item but can't add or remove
 * items, which would break the layout. Only these lists can grow or shrink.
 */
const FIXED_LISTS = new Set<string>([])
export function isFixedList(docKey: string, name: string): boolean {
  return FIXED_LISTS.has(`${docKey}.${name}`)
}
