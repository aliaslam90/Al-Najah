// Builds every page of the website from CMS content (see src/content/defaults.js for the fields).
// Plain text is escaped; …Html fields are cleaned by the CMS server and inserted as HTML.

import RESPONSIVE from './responsive.json'

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))

/** Rich text used inside a heading or paragraph: paragraphs become line breaks. */
const rich = (html) => String(html ?? '').trim().replace(/^<p>/i, '').replace(/<\/p>$/i, '').replace(/<\/p>\s*<p>/gi, '<br>').replace(/<\/?p>/gi, '')

/** Page addresses have no .html (/about). Links saved before that change are cleaned here. */
const cleanPath = (u) => u.replace(/^\/?index\.html(?=[?#]|$)/, '/').replace(/^\/?(about|services|technology|education|cases|case-study|faq|contact)\.html(?=[?#]|$)/, '/$1')

/** Only safe link targets (site paths, anchors, http(s), mailto, tel). */
const url = (u) => {
  const s = cleanPath(String(u ?? '').trim())
  return /^(\/|#|\?|https?:|mailto:|tel:)/i.test(s) ? esc(s) : '#'
}
const ext = (u) => (/^https?:/i.test(String(u)) ? ' target="_blank" rel="noopener noreferrer"' : '')
const each = (list, fn) => (Array.isArray(list) ? list : []).map(fn).join('')

const ARROW = '<svg class="hp-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M5 19L19 5M5 5H19V19" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" stroke-linejoin="miter"/></svg>'
const icon = (name, cls = '') => `<img class="icon ${cls}" src="/assets/icons/${name}.svg" alt="" aria-hidden="true" width="20" height="20">`
/** Smaller copy of an image for phones, when there is one: [url, its width, full width]. */
export const smaller = (src) => RESPONSIVE[src] || (/^\/uploads\/\d{6}-[a-f0-9]{20}r\.webp$/.test(src || '') ? [src.replace(/\.webp$/, '-800.webp'), 800, 1600] : null)
/** src, plus srcset so phones download the smaller copy. */
export const srcAttrs = (src, sizes = '(max-width: 760px) 100vw, 50vw') => {
  const s = smaller(src)
  return `src="${esc(src)}"${s ? ` srcset="${esc(s[0])} ${s[1]}w, ${esc(src)} ${s[2]}w" sizes="${sizes}"` : ''}`
}
const img = (src, alt = '', extra = '', sizes) => `<img ${srcAttrs(src, sizes)} alt="${esc(alt)}"${extra}>`
const caseLink = (id) => `/case-study?case=${encodeURIComponent(id || '')}`
const digits = (s) => String(s || '').replace(/[^\d+]/g, '')
const waLink = (s) => `https://wa.me/${String(s || '').replace(/\D/g, '')}`

export const PAGE = (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index'
const pageOfHref = (href) => {
  const h = String(href || '').split(/[?#]/)[0]
  if (h === '/' || h === '' || /(^|\/)index(\.html)?$/.test(h)) return 'index'
  return h.split('/').pop().replace('.html', '')
}

// ─── Shared parts ─────────────────────────────────────────────────────────

function logo(src, siteName) {
  return `<img class="brand-logo" ${srcAttrs(src, '200px')} alt="${esc(siteName)}" width="1459" height="1078">`
}

function header(c, hasCaseForm) {
  const h = c.global.header, s = c.settings.site
  const links = each(h.links, (l) => {
    const active = pageOfHref(l.href) === PAGE
    return `<a class="${active ? 'active' : ''}" ${active ? 'aria-current="page"' : ''} href="${url(l.href)}">${esc(l.label)}</a>`
  })
  return `<a class="skip-link" href="#main">Skip to content</a><div class="nav-wrap"><nav class="nav" aria-label="Main navigation"><a class="logo" href="/" aria-label="${esc(s.siteName)} home">${logo(h.logo, s.siteName)}</a><div class="nav-bar"><div class="links" id="site-links">${links}</div><a class="order" href="${hasCaseForm ? '#start' : '/contact#start'}">${esc(h.orderButton)} ${icon('arrow')}</a></div><button class="menu" type="button" aria-controls="site-links" aria-expanded="false" data-open-label="${esc(h.menuButton)}" data-close-label="${esc(h.closeButton)}">${esc(h.menuButton)}</button></nav></div>`
}

function whatsappFloat(c) {
  return `<aside aria-label="WhatsApp"><a class="whatsapp-float" href="${waLink(c.settings.site.whatsapp)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(c.global.header.whatsappButtonLabel)}"><img src="/assets/icons/whatsapp-144.webp" alt="" aria-hidden="true" width="48" height="48"></a></aside>`
}

function caseForm(c) {
  const f = c.global['case-form'], s = c.settings.site
  const wa = '<img class="icon" src="/assets/icons/whatsapp-144.webp" alt="" aria-hidden="true" width="20" height="20">'
  return `<section class="case-panel" id="start"><div><div class="eyebrow">${esc(f.eyebrow)}</div><h2>${rich(f.titleHtml)}</h2><p>${esc(f.text)}</p><a class="btn" style="background:#fff" href="${url(f.buttonLink)}">${esc(f.button)}</a><div class="contact-actions"><a href="tel:${digits(s.phone)}"><span class="icon-disc">${icon('phone')}</span><span><small>${esc(s.phoneLabel)}</small>${esc(s.phone)}</span></a><a href="${waLink(s.whatsapp)}" target="_blank" rel="noopener noreferrer"><span class="icon-disc">${wa}</span><span><small>${esc(s.whatsappLabel)}</small>${esc(s.whatsapp)}</span></a><a class="contact-email-action" href="mailto:${esc(s.email)}"><span class="icon-disc">${icon('email')}</span><span><small>${esc(s.emailLabel)}</small>${esc(s.email)}</span></a></div></div><form class="form" data-case-form><div class="eyebrow">${esc(f.formEyebrow)}</div><div class="form-grid"><label class="wide">${esc(f.nameLabel)}<input name="name" autocomplete="name" placeholder="${esc(f.namePlaceholder)}" required></label><label>${esc(f.emailLabel)}<input name="email" type="email" autocomplete="email" placeholder="${esc(f.emailPlaceholder)}" required></label><label>${esc(f.clinicLabel)}<input name="clinic" autocomplete="organization" placeholder="${esc(f.clinicPlaceholder)}"></label><label>${esc(f.phoneLabel)}<input name="phone" type="tel" autocomplete="tel" placeholder="${esc(f.phonePlaceholder)}" pattern="[0-9٠-٩+\\(\\) .\\-]{6,30}" title="Phone number: digits, spaces, + ( ) - only" required></label><label>${esc(f.serviceLabel)}<select name="service"><option>${esc(f.servicePlaceholder)}</option>${each(f.serviceOptions, (o) => `<option>${esc(o)}</option>`)}</select></label></div><button class="btn" type="submit">${esc(f.submitButton)} ${icon('arrow')}</button><p style="font-size:12px">${esc(f.note)}</p><p class="form-status" role="status"></p></form></section>`
}

function footer(c) {
  const f = c.global.footer, s = c.settings.site
  const socials = each(s.socials, (x) => x.url
    ? `<a class="social-icon" href="${url(x.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(x.name)}">${icon(esc(x.name))}</a>`
    : `<span class="social-icon" role="img" aria-label="${esc(x.name)}">${icon(esc(x.name))}</span>`)
  const cols = each(f.columns, (col) => `<div><h2>${esc(col.title)}</h2>${each(col.links, (l) => `<a href="${url(l.href)}">${esc(l.label)}</a>`)}</div>`)
  const bottom = each(f.bottomLinks, (l) => (l.href ? `<a href="${url(l.href)}">${esc(l.label)}</a>` : esc(l.label)) + '　 ')
  return `<footer class="footer"><div class="footer-box"><div class="footer-grid"><div><a class="logo" href="/" aria-label="${esc(s.siteName)} home">${logo(f.logo, s.siteName)}</a><p>${esc(f.tagline)}</p><div class="socials">${socials}</div></div>${cols}<div><h2>${esc(f.newsletterTitle)}</h2><p>${esc(f.newsletterText)}</p><form class="newsletter" data-newsletter><label class="sr-only" for="newsletter-email">${esc(f.newsletterPlaceholder)}</label><input id="newsletter-email" name="email" type="email" required placeholder="${esc(f.newsletterPlaceholder)}" autocomplete="email"><button type="submit">${esc(f.newsletterButton)}</button><p class="form-status" role="status"></p></form></div></div><div class="copyright"><span>${esc(f.copyright)}</span><span>${bottom}<a href="#top" class="back-top">${esc(f.backToTop)} ${icon('up')}</a></span></div></div></footer>`
}

// ─── Pages ────────────────────────────────────────────────────────────────

function home(c) {
  const p = c.pages.home, cases = c.collections.cases.items
  const t = p.testimonials.items.map((x) => [x.quote, x.name, x.place, x.initial])
  const first = t[0] || ['', '', '', '']
  const logos = p.partners.logos
  return `
  <div class="home-page">
    <section class="hp-hero" aria-label="${esc(rich(p.hero.titleHtml).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())}">
      <video class="hp-hero-media" autoplay muted loop playsinline preload="metadata" poster="${esc(innerWidth <= 800 ? smaller(p.hero.posterImage)?.[0] || p.hero.posterImage : p.hero.posterImage)}" aria-label="Precision dental laboratory manufacturing in progress"><source src="${esc(p.hero.video)}" type="video/mp4"></video>
      <div class="hp-hero-shade"></div><div class="hp-hero-copy"><p class="hp-hero-intro">${esc(p.hero.intro)}</p><h1>${rich(p.hero.titleHtml)}</h1><a class="hp-pill dark" href="${url(p.hero.buttonLink)}">${esc(p.hero.button)} <span>${ARROW}</span></a></div>
      <a class="hp-scroll" href="#foundation">${esc(p.hero.scrollLabel)} <span>⌄</span></a>
    </section>
    <section class="hp-stats" aria-label="Laboratory statistics">${each(p.stats, (x) => `<div><strong>${esc(x.value)}</strong><span>${esc(x.label)}</span></div>`)}</section>

    <section class="hp-foundation hp-rounded" id="foundation"><div class="hp-foundation-copy"><p class="hp-kicker">${esc(p.purpose.kicker)}</p><h2>${rich(p.purpose.titleHtml)}</h2><p>${esc(p.purpose.text)}</p><a class="hp-pill dark" href="${url(p.purpose.buttonLink)}">${esc(p.purpose.button)} <span>${ARROW}</span></a></div><div class="hp-foundation-cards">${each(p.purpose.cards, (x, i) => `<article><span>${i + 1}&nbsp;&nbsp; ${esc(x.label)}</span><h3>${esc(x.title)}</h3>${each(x.paragraphs, (q) => `<p>${esc(q)}</p>`)}</article>`)}</div></section>

    <section class="hp-technology hp-band"><div class="hp-two-head"><div><p class="hp-kicker">${esc(p.technology.kicker)}</p><h2>${rich(p.technology.titleHtml)}</h2></div><div><p>${esc(p.technology.text)}</p><a href="${url(p.technology.linkHref)}">${esc(p.technology.linkText)} <span>${ARROW}</span></a></div></div><div class="hp-tech-grid">${each(p.technology.items, (x) => `<article><span class="hp-icon">${img(x.iconImage)}</span><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`)}</div></section>

    <section class="hp-cases hp-band"><div class="hp-section-head"><div><p class="hp-kicker">${esc(p.featuredCases.kicker)}</p><h2>${rich(p.featuredCases.titleHtml)}</h2></div><a href="${url(p.featuredCases.linkHref)}">${esc(p.featuredCases.linkText)} <span>${ARROW}</span></a></div><div class="hp-case-grid">${each(p.featuredCases.items, (x, i) => `<a class="hp-case hp-case-${i + 1}" href="${caseLink(x.caseId)}">${img(x.image, `${x.title}: finished case photo`, ' loading="lazy"')}<span class="hp-photo-shade"></span><span class="hp-case-copy"><small>${esc(x.category)}</small><strong>${esc(x.title)}</strong></span></a>`)}</div></section>

    <section class="hp-services"><div class="hp-two-head"><div><p class="hp-kicker">${esc(p.services.kicker)}</p><h2>${rich(p.services.titleHtml)}</h2></div><p>${esc(p.services.text)}</p></div><div class="hp-service-grid">${each(p.services.items, (x, i) => `<a class="hp-service-card hp-service-${i + 1}" href="${url(x.link)}"><span class="hp-card-top">[ ${i + 1} ] <b>${ARROW}</b></span><span class="hp-service-copy"><strong>${esc(x.title)}${x.titleItalic ? ` <i>${esc(x.titleItalic)}</i>` : ''}</strong><small>${esc(x.text)}</small>${x.badge ? `<em>${esc(x.badge)}</em>` : ''}</span></a>`)}</div></section>

    <section class="hp-workflow"><div class="hp-workflow-head"><p class="hp-kicker">${esc(p.workflow.kicker)}</p><h2>${rich(p.workflow.titleHtml)}</h2><p>${esc(p.workflow.text)}</p></div><div class="hp-workflow-grid">${each(p.workflow.steps, (x, i) => `<article><span class="hp-step-icon">${img(x.iconImage)}<b>${i + 1}</b></span><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`)}</div></section>

    <section class="hp-choose hp-rounded"><div class="hp-choose-head"><p class="hp-kicker">${esc(p.whyChoose.kicker)}</p><h2>${rich(p.whyChoose.titleHtml)}</h2></div><div class="hp-promise"><article><span>${esc(p.whyChoose.promiseLabel)}</span><h3>${esc(p.whyChoose.promiseTitle)}</h3><p>${esc(p.whyChoose.promiseText)}</p></article><div>${each(p.whyChoose.paragraphs, (q) => `<p>${esc(q)}</p>`)}${p.whyChoose.quote ? `<blockquote>${esc(p.whyChoose.quote)}</blockquote>` : ''}</div></div><h3 class="hp-possible"><i>${esc(p.whyChoose.possibleTitle)}</i></h3><div class="hp-cap-grid">${each(p.whyChoose.capabilities, (x, i) => `<article><b>${i + 1}</b><span>${esc(x)}</span></article>`)}</div></section>

    <section class="hp-benefits"><p class="hp-kicker">${esc(p.benefits.kicker)}</p><h2>${rich(p.benefits.titleHtml)}</h2><div class="hp-benefit-grid">${each(p.benefits.items, (x) => `<article><span class="hp-icon white">${img(x.iconImage)}</span><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`)}</div></section>

    <section class="hp-partners hp-band" aria-label="Technology partners"><p class="hp-kicker">${esc(p.partners.kicker)}</p><h2>${esc(p.partners.title)}</h2><p class="hp-partners-copy">${esc(p.partners.text)}</p><div class="hp-logo-viewport"><div class="hp-logo-grid" data-partner-track>${each([...logos, ...logos], (x, i) => `<div class="hp-logo-slide" ${i >= logos.length ? 'aria-hidden="true"' : ''}>${img(x.logo, x.name, ' loading="lazy"', '200px')}</div>`)}</div></div></section>

    <section class="hp-gallery"><div class="hp-section-head"><div><p class="hp-kicker">${esc(p.gallery.kicker)}</p><h2>${rich(p.gallery.titleHtml)}</h2></div><a class="hp-outline" href="${url(p.gallery.buttonLink)}">${esc(p.gallery.button)} <span>${ARROW}</span></a></div><div class="hp-gallery-grid">${each(cases.slice(0, 4), (x) => `<a href="${caseLink(x.id)}">${img(x.image, '', ' loading="lazy"')}<span class="hp-photo-shade"></span><span class="hp-gallery-top"><b>${ARROW}</b></span><span class="hp-gallery-copy"><strong>${esc(x.title)}</strong></span></a>`)}</div></section>

    <section class="hp-testimonials"><div class="hp-test-copy"><p class="hp-kicker">${esc(p.testimonials.kicker)}</p><h2>${rich(p.testimonials.titleHtml)}</h2><p>${esc(p.testimonials.text)}</p><div class="hp-test-controls"><button type="button" data-test-prev aria-label="Previous testimonial">←</button><button type="button" data-test-next aria-label="Next testimonial">→</button><span data-test-count>1 / ${t.length}</span><div class="hp-test-dots" data-test-dots>${each(t, (x, i) => `<button type="button" class="hp-test-dot ${i === 0 ? 'active' : ''}" data-test-dot="${i}" aria-label="Go to testimonial ${i + 1}"></button>`)}</div></div></div><div class="hp-test-card" data-test-card data-testimonials="${esc(JSON.stringify(t))}"><div class="hp-stars">★★★★★</div><blockquote data-test-quote>“${esc(first[0])}”</blockquote><div class="hp-person"><span data-test-initial>${esc(first[3])}</span><p><b data-test-name>${esc(first[1])}</b><small data-test-place>${esc(first[2])}</small></p></div></div></section>
  </div>`
}

function about(c) {
  const p = c.pages.about
  return `
  <div class="about-page">
    <section class="ap-hero">
      <p class="ap-kicker">${esc(p.hero.kicker)}</p>
      <h1>${rich(p.hero.titleHtml)}</h1>
      <p>${esc(p.hero.text)}</p>
    </section>
    <section class="ap-story">
      <div class="ap-story-image">${img(p.story.image, p.story.imageAlt)}</div>
      <div class="ap-story-copy">
        <p class="ap-kicker">${esc(p.story.kicker)}</p>
        <h2>${rich(p.story.titleHtml)}</h2>
        <div>${each(p.story.paragraphs, (q) => `<p>${esc(q)}</p>`)}</div>
      </div>
    </section>
    <section class="ap-direction">
      <article><p class="ap-kicker">${esc(p.visionMission.visionLabel)}</p>${each(p.visionMission.vision, (q) => `<p>${esc(q)}</p>`)}</article>
      <article><p class="ap-kicker">${esc(p.visionMission.missionLabel)}</p>${each(p.visionMission.mission, (q) => `<p>${esc(q)}</p>`)}</article>
    </section>
    <section class="ap-principles">
      <div class="ap-principles-head"><p class="ap-kicker">${esc(p.principles.kicker)}</p><h2>${rich(p.principles.titleHtml)}</h2></div>
      <div class="ap-card-grid">${each(p.principles.items, (x, i) => `<article><span>${i + 1}</span><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`)}</div>
    </section>
  </div>`
}

function services(c) {
  const p = c.pages.services
  return `<div class="services-page"><section class="sp-hero"><p class="sp-kicker">${esc(p.hero.kicker)}</p><h1>${rich(p.hero.titleHtml)}</h1><p>${rich(p.hero.textHtml)}</p></section><div class="sp-list">${each(p.items, (x, i) => `<section id="${esc(x.id)}" class="sp-row ${i % 2 ? 'reverse' : ''}"><div class="sp-image">${img(x.image, x.title)}<span></span></div><div class="sp-copy"><p class="sp-kicker">${esc(x.eyebrow)}</p><h2>${esc(x.title)}</h2><p class="sp-description">${esc(x.description)}</p><ul>${each(x.features, (f) => `<li><img src="/assets/services-page/check.svg" alt="">${esc(f)}</li>`)}</ul></div></section>`)}</div></div>`
}

function education(c) {
  const p = c.pages.education
  const ic = (src) => `<span class="ep-icon">${img(src)}</span>`
  return `<div class="education-page"><div class="ep-inner"><section class="ep-hero"><p class="ep-kicker">${esc(p.hero.kicker)}</p><h1>${esc(p.hero.title)}</h1><p>${rich(p.hero.textHtml)}</p></section><section class="ep-steps"><div><p class="ep-kicker">${esc(p.steps.kicker)}</p><h2>${rich(p.steps.titleHtml)}</h2></div><div class="ep-step-grid">${each(p.steps.items, (x, i) => `<article>${ic(x.iconImage)}<b>${i + 1}</b><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`)}</div></section><section class="ep-include"><p class="ep-kicker">${esc(p.include.kicker)}</p><h2>${rich(p.include.titleHtml)}</h2><div class="ep-include-grid">${each(p.include.items, (x) => `<article><h3>${esc(x.title)}</h3><ul>${each(x.points, (q) => `<li>${esc(q)}</li>`)}</ul></article>`)}</div></section><section class="ep-guidance"><p class="ep-kicker">${esc(p.guidance.kicker)}</p><h2>${rich(p.guidance.titleHtml)}</h2><div class="ep-guidance-grid">${each(p.guidance.items, (x) => `<article>${ic(x.iconImage)}<div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div></article>`)}</div><div class="ep-actions"><a href="${url(p.guidance.primaryButtonLink)}">${esc(p.guidance.primaryButton)} <span>↗</span></a><a href="${url(p.guidance.secondaryButtonLink)}">ⓘ&nbsp; ${esc(p.guidance.secondaryButton)}</a></div></section></div></div>`
}

function technology(c) {
  const p = c.pages.technology
  const ti = (src) => `<img src="${esc(src)}" alt="" aria-hidden="true">`
  return `
  <header class="tech-hero">
    <div class="eyebrow">${esc(p.hero.eyebrow)}</div>
    <h1>${esc(p.hero.title)}</h1>
    <p>${rich(p.hero.textHtml)}</p>
  </header>
  <section class="tech-showcase" aria-label="Technology workflow">
    ${each(p.showcase, (x, i) => `
      <article class="tech-showcase-row ${i % 2 ? 'reverse' : ''}">
        <div class="tech-showcase-image"><img ${srcAttrs(x.image)} alt="${esc(x.title)}" loading="lazy"></div>
        <div class="tech-showcase-copy">
          <span class="tech-icon">${ti(x.iconImage)}</span>
          <div class="eyebrow">${esc(x.eyebrow)}</div>
          <h2>${esc(x.title)}</h2>
          <p>${esc(x.text)}</p>
          ${x.machines && x.machines.length ? `<ul class="tech-machine-list" aria-label="Manufacturing machines">${each(x.machines, (m) => `<li>${esc(m)}</li>`)}</ul>` : ''}
        </div>
      </article>`)}
  </section>
  <section class="tech-stack tech-surface">
    <div class="tech-section-heading"><div class="eyebrow">${esc(p.stack.eyebrow)}</div><h2>${rich(p.stack.titleHtml)}</h2></div>
    <div class="tech-stack-grid">${each(p.stack.items, (x) => `<article class="tech-stack-card"><div class="tech-card-top"><span class="tech-icon">${ti(x.iconImage)}</span><span class="eyebrow">${esc(x.label)}</span></div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`)}</div>
  </section>
  <section class="tech-process">
    <div class="tech-process-intro"><div><div class="eyebrow">${esc(p.process.eyebrow)}</div><h2>${rich(p.process.titleHtml)}</h2></div><p>${esc(p.process.text)}</p></div>
    <div class="tech-steps">${each(p.process.steps, (x, i) => `<article><div class="tech-step-icon"><span>${ti(x.iconImage)}</span><b>${i + 1}</b></div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`)}</div>
  </section>
  <section class="tech-qc tech-surface">
    <div class="tech-section-heading"><div class="eyebrow">${esc(p.qualityControl.eyebrow)}</div><h2>${rich(p.qualityControl.titleHtml)}</h2></div>
    <div class="tech-qc-grid">${each(p.qualityControl.items, (x, i) => `<article><strong>${i + 1}</strong><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></article>`)}</div>
  </section>
  <section class="tech-guidance tech-surface">
    <div class="tech-section-heading"><div class="eyebrow">${esc(p.guidance.eyebrow)}</div><h2>${rich(p.guidance.titleHtml)}</h2></div>
    <div class="tech-guidance-grid">${each(p.guidance.items, (x) => `<article><span class="tech-icon">${ti(x.iconImage)}</span><div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p></div></article>`)}</div>
    <div class="tech-guidance-actions"><a class="btn" href="${url(p.guidance.primaryButtonLink)}">${esc(p.guidance.primaryButton)}</a><a class="btn tech-outline-btn" href="${url(p.guidance.secondaryButtonLink)}">${esc(p.guidance.secondaryButton)}</a></div>
  </section>`
}

function cases(c) {
  const p = c.pages.cases, list = c.collections.cases.items
  const filters = [{ category: 'all', label: p.allFilter }, ...(p.filters || [])]
  return `
  <header class="cases-hero">
    <div class="eyebrow">${esc(p.hero.eyebrow)}</div>
    <h1>${esc(p.hero.title)}</h1>
    <p>${esc(p.hero.text)}</p>
  </header>
  <section class="cases-archive">
    <div class="filters" aria-label="Filter case studies">${each(filters, (f, i) => `<button class="${i === 0 ? 'selected' : ''}" type="button" data-filter="${esc(f.category)}">${esc(f.label)}</button>`)}</div>
    <div class="gallery">${each(list, (x, i) => `<a class="case-card" data-category="${esc(x.category)}" href="${caseLink(x.id)}">
        <img ${srcAttrs(x.image)} alt="${esc(x.title)}: finished case photo" ${i < 2 ? 'fetchpriority="high"' : 'loading="lazy"'}>
        <div class="case-category">${esc(x.categoryLabel)}</div>
        <div class="case-copy"><h2>${esc(x.title)}</h2></div>
        <span class="case-open" aria-hidden="true"><img class="icon" src="/assets/icons/arrow.svg" alt="" width="16" height="16"></span>
      </a>`)}</div>
  </section>`
}

function caseStudy(c) {
  const p = c.pages['case-study'], list = c.collections.cases.items
  if (!list.length) return ''
  const want = new URLSearchParams(location.search).get('case')
  const e = want ? list.find((x) => x.id === want) : list[0]
  if (!e) {
    c.__title = `${p.notFoundTitle} | ${c.settings.site.siteName}`
    c.__description = p.notFoundText
    c.__noindex = true
    return `<section class="cd-missing"><h1>${esc(p.notFoundTitle)}</h1><p>${esc(p.notFoundText)}</p><a class="btn" href="/cases">${esc(p.backText)}</a></section>`
  }
  c.__path = caseLink(e.id)
  const next = list[(list.indexOf(e) + 1) % list.length]
  c.__title = `${e.title} | ${c.settings.site.siteName}`
  c.__description = `${e.title}: ${String(e.categoryLabel).toLowerCase()} dental laboratory case study by ${c.settings.site.siteName}. ${[e.material, e.workflow].filter(Boolean).join(', ')}.`
  const L = p.factLabels
  const facts = [[L.restoration, e.restoration], [L.material, e.material], [L.workflow, e.workflow], [L.turnaround, e.turnaround], [L.shade, e.shade]]
  return `<article class="case-detail">
    <header class="cd-hero">
      <div class="cd-hero-media">${img(e.image, e.title)}</div>
      <div class="cd-hero-shade"></div>
      <div class="cd-hero-copy"><a href="/cases">${esc(p.backText)}</a><p>${esc(e.categoryLabel)} · ${esc(e.restoration)}</p><h1>${esc(e.title)}</h1></div>
    </header>
    <section class="cd-intro">
      <div><p class="eyebrow">${esc(p.overviewEyebrow)}</p><h2>${esc(p.overviewTitle)}</h2></div>
      <p>${esc(p.overviewText)}</p>
    </section>
    <section class="cd-facts" aria-label="Case facts">${each(facts, ([k, v]) => `<div><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`)}</section>
    <section class="cd-story">
      <div class="cd-story-image"><img ${srcAttrs(e.image)} alt="Close view of ${esc(e.title)}" loading="lazy"></div>
      <div class="cd-story-copy"><article><span>01</span><div><p class="eyebrow">${esc(p.challengeEyebrow)}</p><h2>${esc(p.challengeTitle)}</h2><p>${esc(e.challenge)}</p></div></article><article><span>02</span><div><p class="eyebrow">${esc(p.solutionEyebrow)}</p><h2>${esc(p.solutionTitle)}</h2><p>${esc(e.solution)}</p></div></article></div>
    </section>
    <section class="cd-process"><div><p class="eyebrow">${esc(p.processEyebrow)}</p><h2>${rich(p.processTitleHtml)}</h2></div><ol>${each(p.processSteps, (d, o) => `<li><span>${String(o + 1).padStart(2, '0')}</span><strong>${esc(d)}</strong></li>`)}</ol></section>
    <a class="cd-next" href="${caseLink(next.id)}"><span><small>${esc(p.nextLabel)}</small><strong>${esc(next.title)}</strong></span><img class="icon" src="/assets/icons/arrow.svg" alt="" width="16" height="16"></a>
  </article>`
}

function faq(c) {
  const p = c.pages.faq
  return `
  <header class="faq-hero">
    <div class="eyebrow">${esc(p.hero.eyebrow)}</div>
    <h1>${esc(p.hero.title)}</h1>
    <p>${rich(p.hero.textHtml)}</p>
  </header>
  <section class="faq-list">
    ${each(p.groups, (g, s) => `<div class="faq-group">
      <div class="eyebrow">${esc(g.title)}</div>
      <div class="faq-box">${each(g.questions, (q, d) => {
        const open = s === 0 && d === 0, id = `answer-${s}-${d}`
        return `<div class="faq-item ${open ? 'open' : ''}">
          <button class="faq-question" type="button" aria-expanded="${open}" aria-controls="${id}">
            <span>${esc(q.question)}</span><span class="faq-indicator" aria-hidden="true"><img class="icon plus" src="/assets/icons/plus.svg" alt=""><img class="icon minus" src="/assets/icons/minus.svg" alt=""></span>
          </button>
          <div class="answer" id="${id}"><div>${esc(q.answer)}</div></div>
        </div>`
      })}</div>
    </div>`)}
  </section>`
}

function contact(c) {
  const p = c.pages.contact, s = c.settings.site
  const ic = (e) => `<img src="${e === 'whatsapp' ? '/assets/icons/whatsapp-144.webp' : `/assets/contact-page/${e}.svg`}" alt="" aria-hidden="true" width="16" height="16">`
  const rows = [
    ['pin', s.address, '', s.addressLabel],
    ['phone', s.phone, `tel:${digits(s.phone)}`, s.phoneLabel],
    ['whatsapp', s.whatsapp, waLink(s.whatsapp), s.whatsappLabel],
    ['email', s.email, `mailto:${s.email}`, s.emailLabel],
    ['clock', s.hours, '', s.hoursLabel],
  ]
  const q = encodeURIComponent(s.mapQuery || '').replace(/%20/g, '+')
  return `
    <header class="contact-hero">
      <div class="contact-eyebrow">${esc(p.hero.eyebrow)}</div>
      <h1>${esc(p.hero.title)}</h1>
      <p>${rich(p.hero.textHtml)}</p>
    </header>
    <section class="contact-locations" aria-label="Location">
      <div class="contact-address-card">
        <div class="contact-address-list">${each(rows, ([k, v, href, label]) => `<div class="contact-address-row"><span class="icon-disc">${ic(k)}</span><div class="contact-detail"><small>${esc(label)}</small>${href ? `<a href="${esc(href)}"${k === 'whatsapp' ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(v)}</a>` : `<span>${esc(v)}</span>`}</div></div>`)}</div>
      </div>
      <div class="contact-map-card">
        <iframe class="contact-map-iframe" title="${esc(s.siteName)} Location Map" data-map-src="https://www.google.com/maps?q=${q}&z=17&output=embed" width="100%" height="100%" allowfullscreen="" referrerpolicy="no-referrer-when-downgrade"></iframe>
        <div class="contact-map-note">
          <span>${esc(p.mapNoteTitle)}</span>
          <p>${rich(p.mapNoteHtml)}</p>
          <a href="https://www.google.com/maps/dir/?api=1&amp;destination=${q}" target="_blank" rel="noopener noreferrer" class="contact-map-link">${esc(p.directionsButton)}</a>
        </div>
      </div>
    </section>`
}

const PAGES = {
  index: ['home', home], about: ['about', about], services: ['services', services], technology: ['technology', technology],
  education: ['education', education], cases: ['cases', cases], faq: ['faq', faq], contact: ['contact', contact],
  'case-study': ['case-study', caseStudy],
}

/** Whole page HTML for the current URL, plus its title and description. */
export function renderSite(c) {
  const [key, fn] = PAGES[PAGE] || PAGES.index
  const page = c.pages[key] || {}
  const hasCaseForm = page.showCaseForm !== false
  const main = fn(c) + (hasCaseForm ? caseForm(c) : '')
  const html = `<div class="shell page-${PAGE}" id="top">${header(c, hasCaseForm)}<main id="main">${main}</main>${footer(c)}${whatsappFloat(c)}</div>`
  return { html, title: c.__title || page.seo?.title || c.settings.site.siteName, description: c.__description || page.seo?.description || '', path: c.__path, noindex: !!c.__noindex }
}
