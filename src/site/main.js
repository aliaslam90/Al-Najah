// Website entry: load published CMS content, lay it over the built-in content, render the page.
import { ALL_DEFAULTS } from '../content/defaults.js'
import { localize, overlay, stripHidden } from '../content/core.ts'
import { renderSite } from './render.js'
import { initInteractions } from './interactions.js'
import { initializeHomeGallery } from '../../home-gallery.js'
import { setFormMessages } from '../../forms.js'

const KIND = { page: 'pages', collection: 'collections', global: 'global', settings: 'settings' }
const params = new URLSearchParams(location.search)
const PREVIEW = params.has('preview')
const IN_CMS_FRAME = window.parent !== window && params.has('cmsframe')

/** Published content (or, with ?preview=1 for signed-in editors, saved drafts). Never blocks for long. */
async function loadContent(timeoutMs = 2500) {
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null
  const t = ctrl && setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(PREVIEW ? '/cms/api/preview' : '/content/site.json', { ...(PREVIEW ? { cache: 'no-store' } : {}), credentials: 'same-origin', ...(ctrl ? { signal: ctrl.signal } : {}) })
    if (!res.ok) return {}
    const data = await res.json()
    return data && typeof data === 'object' ? data : {}
  } catch {
    return {}
  } finally {
    if (t) clearTimeout(t)
  }
}

/** Defaults + CMS content → plain content object the templates read (hidden list items removed). */
function build(cms) {
  const c = { pages: {}, collections: {}, global: {}, settings: {} }
  for (const [key, def] of Object.entries(ALL_DEFAULTS)) {
    const [prefix, name] = key.split(':')
    const kind = KIND[prefix]
    c[kind][name] = stripHidden(localize(overlay(def, cms?.[kind]?.[name]), 'en'))
  }
  return c
}

function paint(c, first) {
  const { html, title, description } = renderSite(c)
  const y = window.scrollY
  document.querySelector('#app').innerHTML = html
  document.title = title
  if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description)
  setFormMessages(c.global['case-form'].messages)
  initializeHomeGallery(c.collections.cases.items)
  if (first) initInteractions()
  else { import('../../forms.js').then((m) => m.initializeForms()); window.scrollTo(0, y) }
}

function hideLoader() {
  const el = document.querySelector('[data-site-loader]')
  if (!el) return
  requestAnimationFrame(() => document.documentElement.classList.add('site-ready'))
  setTimeout(() => el.remove(), 650)
}

const cms = await loadContent()
const site = { pages: {}, collections: {}, global: {}, settings: {}, ...cms }
paint(build(site), true)
hideLoader()

// Inside the CMS editor's preview: show unsaved changes as they are typed, and let a click pick the text to edit.
if (IN_CMS_FRAME) {
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'cms-draft') return
    const [prefix, name] = String(e.data.docKey).split(':')
    const kind = KIND[prefix]
    if (!kind || !name) return
    site[kind] = { ...site[kind], [name]: e.data.data }
    paint(build(site), false)
  })
  installPicker()
  window.parent.postMessage({ type: 'cms-ready' }, location.origin)
}

function installPicker() {
  const style = document.createElement('style')
  // The page is redrawn on every change, so the top banner's fade-in never runs again: show it straight away
  const hero = ':is(.ap-hero,.sp-hero,.tech-hero,.ep-hero,.cases-hero,.faq-hero,.contact-hero)'
  const homeHero = '.hp-hero-copy :is(h1,.hp-pill),.hp-scroll'
  style.textContent = `${hero},${hero} :is(h1,p),${homeHero}{opacity:1!important;animation:none!important}` + '.cms-hover{outline:2px dashed #1a1a1a!important;outline-offset:2px;cursor:pointer!important}'
  document.head.appendChild(style)
  let last = null
  const target = (n) => {
    while (n && n !== document.body) {
      if (n instanceof HTMLImageElement || n instanceof HTMLVideoElement) return n
      if (Array.from(n.childNodes).some((x) => x.nodeType === 3 && x.textContent.trim().length > 1)) return n
      n = n.parentElement
    }
    return null
  }
  document.addEventListener('mouseover', (e) => { const t = target(e.target); if (t === last) return; last?.classList.remove('cms-hover'); t?.classList.add('cms-hover'); last = t }, true)
  document.addEventListener('click', (e) => {
    e.preventDefault(); e.stopPropagation()
    const t = target(e.target)
    if (!t) return
    const texts = []
    let n = t
    for (let i = 0; n && i < 4; i++, n = n.parentElement) {
      if (n instanceof HTMLImageElement) texts.push(n.alt)
      const own = Array.from(n.childNodes).filter((x) => x.nodeType === 3).map((x) => x.textContent.trim()).join(' ').trim()
      if (own) texts.push(own)
      if (i > 0) texts.push(...Array.from(n.querySelectorAll('h1,h2,h3,h4,p,span,img')).slice(0, 12).map((x) => x.alt || x.textContent.trim()))
    }
    const src = t.currentSrc || t.querySelector?.('source')?.getAttribute('src') || ''
    window.parent.postMessage({ type: 'cms-pick', texts: texts.filter(Boolean), src, path: location.pathname }, location.origin)
  }, true)
}
