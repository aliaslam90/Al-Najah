// Built-in content of the Al Najah website: every text, image and list on every page.
// The CMS starts from this (npm run cms:seed) and the site falls back to it if published content can't load.
// Field naming drives the CMS editor: …Html → rich text, …Image / image / src / logo → image picker, video → video upload.

const H = '/assets/home/'
const T = '/assets/technology-page/'
const E = '/assets/education-page/'

export const settingsSite = {
  phone: '+97125587947',
  phoneLabel: 'Landline',
  whatsapp: '+971 52 777 0075',
  whatsappLabel: 'WhatsApp',
  email: 'info@alnajahlab.com',
  emailLabel: 'Email',
  address: 'Mr. Juma Mubarak Juma Salem Building, 9th floor, Abu Dhabi, United Arab Emirates.',
  addressLabel: 'Visit us',
  hours: 'Sunday to Friday, 09:00 – 20:00',
  hoursLabel: 'Opening hours',
  mapQuery: 'Al Najah Dental Lab, Mr. Juma Mubarak Juma Salem Building, Abu Dhabi, United Arab Emirates',
  socials: [
    { name: 'instagram', url: '' },
    { name: 'linkedin', url: '' },
    { name: 'facebook', url: '' },
  ],
  siteName: 'Al Najah Dental Lab',
}

export const globalHeader = {
  logo: '/assets/icons/logo-stacked.png',
  links: [
    { label: 'Home', href: '/' },
    { label: 'About Us', href: '/about' },
    { label: 'Products & Services', href: '/services' },
    { label: 'Technology', href: '/technology' },
    { label: 'Education', href: '/education' },
    { label: 'Gallery', href: '/cases' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Contact Us', href: '/contact' },
  ],
  orderButton: 'Order Now',
  menuButton: 'Menu',
  closeButton: 'Close',
  whatsappButtonLabel: 'Chat with Al Najah Dental Lab on WhatsApp',
}

export const globalFooter = {
  logo: '/assets/icons/logo-stacked.png',
  tagline: 'The Silent Art Behind Every Confident Smile',
  columns: [
    { title: 'Company', links: [
      { label: 'About Us', href: '/about' },
      { label: 'Gallery', href: '/cases' },
      { label: 'Digital Workflow', href: '/technology' },
      { label: 'Contact', href: '/contact' },
    ] },
    { title: 'Services', links: [
      { label: 'Fixed Prosthetics', href: '/services' },
      { label: 'Implant Solutions', href: '/services' },
      { label: 'Aesthetics', href: '/services' },
      { label: 'Digital Dentistry', href: '/technology' },
    ] },
  ],
  newsletterTitle: 'Stay informed',
  newsletterText: 'Updates on digital dentistry, new capabilities, and clinical insights.',
  newsletterPlaceholder: 'Email address',
  newsletterButton: 'Join',
  copyright: '© 2026 Al Najah Dental Lab. All rights reserved.',
  bottomLinks: [
    { label: 'Privacy', href: '' },
    { label: 'Terms', href: '' },
  ],
  backToTop: 'Back to top',
}

export const globalCaseForm = {
  _note: 'The “Start a Case” box shown near the bottom of most pages.',
  eyebrow: 'Start a Case',
  titleHtml: 'Send us your<br>next case.',
  text: 'Partner with Al Najah Dental Lab for precision restorations and end-to-end case support. Submit a brief request, our team responds within one business day.',
  button: 'Start a Case',
  buttonLink: '/contact',
  formEyebrow: '[ Case Request ]',
  nameLabel: 'Your name *',
  namePlaceholder: 'Dr. Full Name',
  emailLabel: 'Email *',
  emailPlaceholder: 'you@clinic.com',
  clinicLabel: 'Clinic',
  clinicPlaceholder: 'Clinic name',
  phoneLabel: 'Contact number *',
  phonePlaceholder: 'Contact number',
  serviceLabel: 'Case type',
  servicePlaceholder: 'Select service',
  serviceOptions: ['Fixed Prosthetics', 'Implant Solutions'],
  submitButton: 'Submit Case Request',
  note: 'We will contact you for your case.',
  messages: {
    sending: 'Sending…',
    caseSent: 'Your case request was sent successfully. Thank you!',
    newsletterSent: 'Your newsletter request was sent successfully. Thank you!',
    tooMany: 'Too many requests. Please wait 10 minutes before trying again, or email info@alnajahlab.com.',
    invalid: 'Please check your name, email and phone number, then try again.',
    unavailable: 'Our email service is temporarily unavailable. Please try again later or email info@alnajahlab.com.',
    failed: 'The website could not process your request. Please email info@alnajahlab.com.',
    timeout: 'Sending took longer than expected. Delivery is unconfirmed; please contact info@alnajahlab.com before resubmitting.',
    offline: 'Unable to reach the website. Check your connection and try again, or email info@alnajahlab.com.',
  },
}

// ─── Pages ────────────────────────────────────────────────────────────────

export const pageHome = {
  seo: { title: 'Dental Lab in Abu Dhabi, UAE | Al Najah Dental Lab', description: 'Abu Dhabi dental laboratory for crowns, bridges, implants, veneers, dentures and aligners. Digital workflow, skilled technicians. Send us your next case.' },
  hero: {
    video: '/assets/hero-web-CRLsv-6o.mp4',
    posterImage: H + '424-2387-img-photo160681184168923dfddce3e95.webp',
    intro: 'Al Najah Dental Lab',
    titleHtml: 'The Silent Art Behind<br>Every Confident Smile',
    button: 'Start a Case',
    buttonLink: '#start',
    scrollLabel: 'Scroll',
  },
  stats: [
    { value: '600+', label: 'Partner Clinics' },
    { value: '14+', label: 'Years of Experience' },
    { value: '500K+', label: 'Cases Delivered' },
    { value: '3 days', label: 'Average Turnaround' },
  ],
  purpose: {
    kicker: 'Our Purpose',
    titleHtml: 'Built on Craft.<br><i>Driven by Care.</i>',
    text: 'At Al Najah Dental Lab, our technicians bring together skilled craftsmanship, advanced technology, and an eye for natural aesthetics. Working closely with clinicians, we refine every detail to create restorations that reflect the patient\'s individuality and the dentist\'s vision.',
    button: 'About Our Lab',
    buttonLink: '/about',
    cards: [
      { label: 'Our Vision', title: 'To Be the Region\'s Trusted Reference', paragraphs: [
        'To become the region\'s most trusted premium dental laboratory reference, recognized for precision, natural aesthetics, and unwavering reliability.',
        'We envision a future where dentists rely on Al Najah Dental Lab as their preferred laboratory partner for complex and aesthetic cases, confident that every result will meet the highest standards of quality and authenticity.',
        'Our vision is to elevate laboratory craftsmanship and set a benchmark for excellence that inspires clinicians and advances patient care across the region.',
      ] },
      { label: 'Our Mission', title: 'Crafting Precision. Supporting Clinicians.', paragraphs: [
        'To support clinicians in delivering exceptional dentistry through precision-crafted dental solutions that combine advanced technology, aesthetic sensitivity, and disciplined craftsmanship.',
        'We work as an extension of the dentist, refining every detail until each restoration feels natural, accurate, and worthy of the patient who will wear it.',
        'Through innovation, continuous education, and unwavering dedication, we transform laboratory work into a trusted partnership that enhances clinical outcomes and professional confidence.',
      ] },
    ],
  },
  technology: {
    kicker: 'Digital Dentistry',
    titleHtml: 'Technology that earns<br><i>clinical confidence.</i>',
    text: 'Every restoration runs through a fully digital pipeline of scanning, design, milling, and printing, operated by technicians who treat the software as a tool, not a shortcut.',
    linkText: 'Explore our technology',
    linkHref: '/technology',
    items: [
      { iconImage: H + '424-2494-img-svg1.svg', title: 'Intraoral Scanning', text: 'Open-system digital impressions with sub-micron accuracy from any major scanner.' },
      { iconImage: H + '424-2494-img-svg2.svg', title: 'Digital Design', text: 'Restorations designed by senior technicians in CAD software with full version control.' },
      { iconImage: H + '424-2494-img-svg3.svg', title: 'CAD/CAM', text: 'End-to-end computer-aided design and manufacturing for consistent, repeatable results.' },
      { iconImage: H + '424-2494-img-svg4.svg', title: 'Milling Technologies', text: 'Six-axis wet and dry milling across zirconia, titanium, and PMMA.' },
      { iconImage: H + '424-2494-img-svg5.svg', title: '3D Printing', text: 'In-house printing of models, surgical guides, and try-ins often overnight.' },
    ],
  },
  featuredCases: {
    kicker: 'Featured Cases',
    titleHtml: 'Selected work, with the clinical<br><i>detail that matters.</i>',
    linkText: 'View full case studies',
    linkHref: '/cases',
    items: [
      { image: H + 'updated-anterior-20261006.webp', category: 'Aesthetic', title: 'Anterior Lithium Disilicate Veneers', caseId: 'anterior-veneers' },
      { image: H + 'updated-full-arch-20261006.webp', category: 'Implant', title: 'Single Full-Arch Zirconia, Screw-Retained - Cemented', caseId: 'full-arch-zirconia' },
      { image: H + 'updated-posterior-20261006.webp', category: 'Restorative', title: 'Anterior and Posterior Crown and Bridge', caseId: 'posterior-crowns' },
      { image: H + 'updated-denture-20261006.webp', category: 'Removable', title: 'Full dentures and partial, orthodontic appliances', caseId: 'digital-denture' },
    ],
  },
  services: {
    kicker: 'Our Services',
    titleHtml: 'Comprehensive<br><i>dental solutions.</i>',
    text: 'From fixed prosthetics to digital workflows, every restoration delivered with precision, care, and master craftsmanship.',
    items: [
      { title: 'Fixed', titleItalic: 'Prosthetics', text: 'Crowns, bridges, and inlays crafted with precision for lasting aesthetics and function.', badge: 'Most Requested', link: '/services' },
      { title: 'Removable Prosthetics', titleItalic: '', text: 'Complete and partial dentures designed for comfort, fit, and natural appearance.', badge: '', link: '/services' },
      { title: 'Implant Solutions', titleItalic: '', text: 'Custom abutments, screw-retained crowns, and implant-supported bridges.', badge: '', link: '/services' },
      { title: 'Aesthetic and Cosmetic', titleItalic: '', text: 'Veneers, smile design, and layered restorations for exceptional cosmetic results.', badge: '', link: '/services' },
      { title: 'Orthodontic Appliances', titleItalic: '', text: 'Retainers, aligners, and functional appliances fabricated to specification.', badge: '', link: '/services' },
    ],
  },
  workflow: {
    kicker: 'Digital Workflow',
    titleHtml: 'From scan to smile,<br><i>in five clear steps.</i>',
    text: 'Every case follows the same documented path, you always know exactly where your restoration is in the lab.',
    steps: [
      { iconImage: H + '424-2716-img-svg.svg', title: 'Scan', text: 'Upload an intraoral scan or send an impression. Open STL from any major scanner.' },
      { iconImage: H + '424-2716-img-svg1.svg', title: 'Design', text: 'A senior designer drafts the restoration in software.' },
      { iconImage: H + '424-2716-img-svg2.svg', title: 'Approval', text: 'Review the design and sign off or request adjustments before we manufacture.' },
      { iconImage: H + '424-2716-img-svg3.svg', title: 'Manufacturing', text: 'Six-axis milling, 3D printing, layering, and three documented QC checkpoints.' },
      { iconImage: H + '424-2716-img-svg4.svg', title: 'Delivery', text: 'Sterile-packed delivery to your clinic, with follow-up after seating.' },
    ],
  },
  whyChoose: {
    kicker: 'Why Choose Us',
    titleHtml: '<i>Where every case is treated like<br>it carries your name.</i>',
    promiseLabel: 'The Promise',
    promiseTitle: 'A restoration is never just a restoration.',
    promiseText: 'It is a patient sitting in your chair, trusting that what you place will feel like it was always theirs. We build for that moment, and we have done so since 2012.',
    paragraphs: [
      'We design the entire process so the work fits the first time, from the first scan to the case in your hand. When we give you a date, we mean it. When you call, a real person who knows your case answers. And when a patient smiles at the result, that is the only review we are working for.',
      'This is what a partnership feels like when precision, honesty, and care are not promises on a page, but the way we work every single day.',
    ],
    quote: 'Bring us your most difficult case. That is where we do our best work.',
    possibleTitle: 'What Makes This Possible',
    capabilities: [
      'Professional Technicians',
      'Expert Implant and Full Arch Solutions',
      'Premium Certified Materials',
      'Multi Stage Quality Assurance',
      'Predictable Turnaround Times',
      'Advanced Cases',
      'Personalized Communication',
    ],
  },
  benefits: {
    kicker: 'Why Choose Us',
    titleHtml: 'Get the best<br><i>from every case.</i>',
    items: [
      { iconImage: H + '424-2862-img-svg.svg', title: 'Precision', text: 'Every restoration is measured, checked, and re-checked before it leaves the lab.' },
      { iconImage: H + '424-2862-img-svg1.svg', title: 'Reliability', text: 'Consistent turnaround times you can build a patient schedule around.' },
      { iconImage: H + '424-2862-img-svg2.svg', title: 'Innovation', text: 'Continuous investment in digital scanning, design, and manufacturing technology.' },
      { iconImage: H + '424-2862-img-svg3.svg', title: 'Accountability', text: 'A named point of contact for every doctor, and full traceability on every case.' },
    ],
  },
  partners: {
    kicker: 'Quality You Can Trust',
    title: 'Partners',
    text: 'Our lab uses trusted, industry-leading brands to deliver quality and reliability in every result.',
    logos: [
      { logo: H + 'partner-datron.png', name: 'Datron' },
      { logo: H + 'partner-dynamic.png', name: 'Dynamic Abutment Solutions' },
      { logo: H + 'partner-ivoclar.png', name: 'Ivoclar' },
      { logo: H + 'partner-vita.png', name: 'Vita' },
      { logo: H + 'partner-zirkonzahn.png', name: 'Zirkonzahn' },
      { logo: H + 'partner-zircon.png', name: 'Zircon Medical Equipment' },
      { logo: H + 'partner-dentium.png', name: 'Dentium' },
    ],
  },
  gallery: {
    _note: 'The moving strip of case photos. The photos come from Lists → Case studies.',
    kicker: 'Featured Work',
    titleHtml: 'Precision. Artistry.<br><i>Quiet detail.</i>',
    button: 'View Full Gallery',
    buttonLink: '/cases',
  },
  testimonials: {
    kicker: 'Doctor Stories',
    titleHtml: 'Trusted by<br><i>Middle East clinicians.</i>',
    text: 'Real experiences from our clinic partners, leaders in their fields who depend on Al Najah Dental Lab for exceptional results.',
    items: [
      { quote: 'The precision of their zirconia restorations is unmatched. We rarely need chairside adjustments, which saves us significant time and keeps our patients delighted.', name: 'Dr. Ahmed', place: 'Dubai Premier Dental · Dubai, UAE', initial: 'A' },
      { quote: 'Every case arrives beautifully finished and on schedule. Their technicians communicate clearly and solve complex details before they ever reach the chair.', name: 'Dr. Sara', place: 'Gulf Smile Clinic · Abu Dhabi, UAE', initial: 'S' },
      { quote: 'Their digital workflow gives our team confidence. Design approvals are fast, predictable, and genuinely collaborative.', name: 'Dr. Omar', place: 'Pearl Dental Centre · Doha, Qatar', initial: 'O' },
      { quote: 'Al Najah Dental Lab has become a trusted extension of our clinic, delivering precise work, thoughtful support, and remarkable consistency.', name: 'Dr. Lina', place: 'The Dental Studio · Manama, Bahrain', initial: 'L' },
    ],
  },
  showCaseForm: true,
}

export const pageAbout = {
  seo: { title: 'About Al Najah Dental Lab | Abu Dhabi Since 2012', description: 'Meet the Abu Dhabi dental lab behind the smile: skilled technicians, digital precision and careful hand finishing since 2012.' },
  hero: {
    kicker: 'About Al Najah Dental Lab',
    titleHtml: 'The Quiet Art Behind <i>Every Confident Smile</i>',
    text: 'From a small lab in Abu Dhabi to the Middle East\'s most trusted prosthetic partner, built one restoration at a time.',
  },
  story: {
    image: '/assets/about-page/lab-interior.webp',
    imageAlt: 'Al Najah Dental Lab dental technician hand-finishing a restoration',
    kicker: 'Our Story',
    titleHtml: 'The partner behind <i>every dentist\'s best work.</i>',
    paragraphs: [
      'Behind every Al Najah Dental Lab restoration is a skilled dental technician with an eye for detail and a deep respect for the craft. Our technicians combine hands-on expertise with digital precision, carefully refining every contour, contact, and shade for a result that feels natural to the patient.',
      'Working closely with clinicians, we bring their vision to life with care and consistency. Every case carries their trust and our responsibility to deliver work worthy of it.',
    ],
  },
  visionMission: {
    visionLabel: 'Our Vision',
    vision: pageHome.purpose.cards[0].paragraphs.slice(),
    missionLabel: 'Our Mission',
    mission: pageHome.purpose.cards[1].paragraphs.slice(),
  },
  principles: {
    kicker: 'What We Stand For',
    titleHtml: 'Seven principles <i>that shape<br> every case.</i>',
    items: [
      { title: 'Precision', text: 'Accuracy is not a step in our process. It is our language.' },
      { title: 'Craftsmanship', text: 'Excellence is built by hands that care and eyes that understand.' },
      { title: 'Partnership', text: 'True partnership means reliability without question and support without noise.' },
      { title: 'Responsibility', text: 'Responsibility is the foundation of trust and the measure of our professionalism.' },
      { title: 'Authentic Aesthetics', text: 'True aesthetics are felt before they are seen.' },
      { title: 'Innovation', text: 'Progress strengthens our craft and supports modern clinical care.' },
      { title: 'Dedication', text: 'Dedication is what transforms skill into mastery.' },
    ],
  },
  showCaseForm: false,
}

export const pageServices = {
  seo: { title: 'Crowns, Implants & Dentures | Dental Lab Services UAE', description: 'Fixed and removable prosthetics, implant restorations, veneers and orthodontic appliances for clinics across the UAE, made by Al Najah Dental Lab.' },
  hero: {
    kicker: 'Products & Services',
    titleHtml: '200+ Services, <i>Every Case Covered</i>',
    textHtml: 'Everything your clinic needs, in one lab. Our services span five categories: fixed prosthetics, removable,<br>implant, orthodontic, and digital solutions, all handled in-house.',
  },
  items: [
    { id: 'fixed', image: '/assets/services-page/crowns-bridges.webp', eyebrow: '1 Fixed Prosthetics', title: 'Crowns, Bridges & Inlays',
      description: 'Precision-milled and hand-finished crowns and bridges. Each case is matched to clinical context, material, margin, and contour.',
      features: ['Zirconia crowns', 'Lithium disilicate (e.max) crowns', 'PFM and full-cast crowns', 'Anterior and posterior bridges', 'Inlays, onlays, and overlays', 'Maryland bridges'] },
    { id: 'removable', image: '/assets/services-page/complete-partial-dentures.webp', eyebrow: '2 Removable Prosthetics', title: 'Complete & Partial Dentures',
      description: 'Digitally designed dentures that fit on first try. Traditional craftsmanship in setup and characterization, modern accuracy in base adaptation.',
      features: ['Conventional complete dentures', 'Digital CAD/CAM dentures', 'Cast partial frameworks', 'Flexible Dentures', 'Implant-retained overdentures', 'Immediate and transitional dentures'] },
    { id: 'implants', image: '/assets/services-page/implant-solutions.webp', eyebrow: '3 Custom Abutments & Restorations', title: 'Implant Solutions',
      description: 'Full-arch to single-tooth implant restorations. Screw-retained, cement-retained, and hybrid solutions designed around your implant system.',
      features: ['Custom titanium abutments', 'Zirconia hybrid abutments', 'Screw-retained single crowns', 'Implant-supported bridges', 'Full-arch zirconia (All-on-X)', 'Bar overdentures and locator setups'] },
    { id: 'aesthetic', image: '/assets/services-page/veneers-smile-design.webp', eyebrow: '4 Aesthetic & Cosmetic', title: 'Veneers & Smile Design',
      description: 'Layered porcelain and pressed ceramic veneers with hand-stained characterization. Full smile design with digital mockups and try-in stages.',
      features: ['Lithium disilicate veneers', 'Feldspathic porcelain veneers', 'Layered zirconia crowns', 'Digital smile design (DSD)', '3D-printed mockups', 'Wax-up and provisional design'] },
    { id: 'orthodontic', image: '/assets/services-page/aligners-retainers-functional.webp', eyebrow: '5 Orthodontic Appliances', title: 'Aligners, Retainers & Functional',
      description: 'In-house aligner design and printing, plus a full range of functional and retention appliances. Fast turnaround for active treatment cases.',
      features: ['Clear aligner sets', 'Essix and Hawley retainers', 'Twin-block and bionator appliances', 'Expanders (RPE, Quad-helix)', 'Nightguards and bite splints', 'Sleep apnea appliances'] },
  ],
  showCaseForm: true,
}

export const pageTechnology = {
  seo: { title: 'CAD/CAM Milling & 3D Printing | Digital Dental Lab UAE', description: 'How Al Najah Dental Lab works: open STL scans, CAD design, in-house milling, 3D printing and three quality checks on every restoration.' },
  hero: {
    eyebrow: 'Technology',
    title: 'Digital workflow, human judgment.',
    textHtml: 'The hardware, software, and people that turn a scan into a seated restoration <br>with the same precision, every case.',
  },
  showcase: [
    { image: T + 'scanning.webp', iconImage: T + 'scan.svg', eyebrow: 'Intraoral Scanning', title: 'Digital impressions, sub-micron accurate', text: 'We accept open STL/PLY files from any major scanner, eliminating impression distortion and remakes.', machines: [] },
    { image: T + 'design.webp', iconImage: T + 'design.svg', eyebrow: 'Digital Design', title: 'Cad/Cam', text: 'Every case is drafted with Smile Composer. You receive a 3D preview to approve before milling.', machines: [] },
    { image: T + 'manufacturing.webp', iconImage: T + 'manufacturing.svg', eyebrow: 'Manufacturing', title: 'Manufacturing', text: 'Our mills handle zirconia, titanium, and PMMA, wet and dry, with weekly calibration.', machines: ['Sirona MC XL', 'Zirkonzahn M5 Speed', 'Roland DWX', 'Datron D5'] },
    { image: T + 'post-processing.webp', iconImage: T + 'printing.svg', eyebrow: '3D Printing', title: 'Post-processing', text: 'Formlabs Form 4B and Asiga MAX UV printers produce surgical guides, working models, and aesthetic try-ins in-house, keeping turnaround fast.', machines: [] },
  ],
  stack: {
    eyebrow: 'The Full Stack',
    titleHtml: 'Equipment, software,<br><i>and the people behind it.</i>',
    items: [
      { iconImage: T + 'scan.svg', label: 'Scanning', title: 'Lab & Intraoral Scanners', text: 'Sub-micron accuracy with full impression and model digitization.' },
      { iconImage: T + 'manufacturing.svg', label: 'Design', title: 'Softwares', text: 'Multi-designer collaboration with version control on every case.' },
      { iconImage: T + 'mill.svg', label: 'Milling', title: 'CAM & Milling', text: 'Wet and dry milling across zirconia, titanium, and PMMA.' },
      { iconImage: T + 'printing.svg', label: 'Printing', title: '3D Printing', text: 'Surgical guides, models, try-ins, and aligners.' },
      { iconImage: T + 'materials.svg', label: 'Materials', title: 'Premium Material Stock', text: 'Only original-source materials. Full traceability and shade verification on every block, disc, and ingot.' },
      { iconImage: T + 'quality.svg', label: 'Quality', title: 'QC & Calibration', text: 'Three documented quality checkpoints per case. Weekly calibration of all scanners and mills.' },
    ],
  },
  process: {
    eyebrow: 'Digital Workflow',
    titleHtml: 'From scan to smile,<br><i>in five clear steps.</i>',
    text: 'Every case follows the same documented path. You always know exactly where your restoration is in the lab.',
    steps: [
      { iconImage: T + 'step-scan.svg', title: 'Scan', text: 'Upload an intraoral scan or send an impression. Open STL from any major scanner.' },
      { iconImage: T + 'step-design.svg', title: 'Design', text: 'A senior designer drafts the restoration in software.' },
      { iconImage: T + 'step-approval.svg', title: 'Approval', text: 'Review the design and sign off or request adjustments before we manufacture.' },
      { iconImage: T + 'step-manufacturing.svg', title: 'Manufacturing', text: 'Six-axis milling, 3D printing, layering, and three documented QC checkpoints.' },
      { iconImage: T + 'step-delivery.svg', title: 'Delivery', text: 'Sterile-packed delivery to your clinic, with follow-up after seating.' },
    ],
  },
  qualityControl: {
    eyebrow: 'Quality Control',
    titleHtml: 'Three checkpoints,<br><i>documented on every case.</i>',
    items: [
      { title: 'Design QC', text: 'Senior CAD designer reviews margin definition, occlusal contacts, and contour before milling. 3D preview signed off.' },
      { title: 'Post-mill QC', text: 'Marginal fit measured under microscope at 10x. Internal adaptation checked against verified model.' },
      { title: 'Pre-dispatch QC', text: 'Shade verified under D65 daylight. Contact strength, surface polish, and packaging signed by QC lead.' },
    ],
  },
  guidance: {
    eyebrow: 'Guidance & Support',
    titleHtml: 'Get the best<br><i>from every case.</i>',
    items: [
      { iconImage: T + 'scan.svg', title: 'Scanning best practice', text: 'Keep the field dry, capture margins last, and avoid scan jumps. We accept scans from all scanners.' },
      { iconImage: T + 'file.svg', title: 'File formats we accept', text: 'Open STL and PLY from any scanner, plus a completed Rx. No proprietary lock-in. Send what your system exports.' },
      { iconImage: T + 'shade.svg', title: 'Communicating shade', text: 'Send shade photos under D65 daylight with a tab in frame. Free try-in available for high-stakes aesthetic cases.' },
      { iconImage: T + 'support.svg', title: 'Direct technician support', text: 'Talk to the technician handling your case, not a call centre. Reach us by phone, email, or the portal chat.' },
    ],
    primaryButton: 'Contact a Technician ↗',
    primaryButtonLink: '/contact#start',
    secondaryButton: 'Read the FAQ',
    secondaryButtonLink: '/faq',
  },
  showCaseForm: true,
}

export const pageEducation = {
  seo: { title: 'How to Send a Dental Lab Case | Al Najah Dental Lab', description: 'What to include with your case: scans, bite registration, shade photos and prescription, plus turnaround times and technician support.' },
  hero: {
    kicker: 'Resources & Support',
    title: 'Practical guidance for every case.',
    textHtml: 'Practical guidance for clinicians, how to submit a case, what to include,<br>and how to get the best result from every restoration.',
  },
  steps: {
    kicker: 'How to Submit a Case',
    titleHtml: 'Four steps,<br><i>chairside to delivery.</i>',
    items: [
      { iconImage: E + 'scan.svg', title: 'Prepare the scan', text: 'Capture a clean full-arch scan with clear margins and a bite registration. Add retracted + natural smile photos for aesthetic cases.' },
      { iconImage: E + 'upload.svg', title: 'Upload or send', text: 'Drop open STL files into our partner portal, or arrange impression pickup on our daily Middle East courier route.' },
      { iconImage: E + 'review.svg', title: 'Review the design', text: 'Receive a 3D preview within 24 hours. Approve or request adjustments before manufacturing begins.' },
      { iconImage: E + 'receive.svg', title: 'Receive the case', text: 'Sterile-packed delivery with a signed QC card. We follow up after seating to confirm fit and function.' },
    ],
  },
  include: {
    kicker: 'What to Include',
    titleHtml: 'Get it right<br><i>the first time.</i>',
    items: [
      { title: 'Required with every case', points: ['Full upper & lower scan', 'Bite registration', 'Completed Rx form', 'Shade photos (aesthetic cases)'] },
      { title: 'Supported scanners', points: ['We support all scanners.'] },
      { title: 'Turnaround at a glance', points: ['Individual crown  3 days', 'Full-arch / aesthetic  5–7 days', 'Rush service  24–48 hours', 'Same-day zones  Dubai & Riyadh'] },
    ],
  },
  guidance: {
    kicker: 'Guidance & Support',
    titleHtml: 'Get the best<br><i>from every case.</i>',
    items: [
      { iconImage: E + 'scan.svg', title: 'Scanning best practice', text: 'Keep the field dry, capture margins last, and avoid scan jumps. We accept TRIOS, Medit, iTero, Primescan, and Carestream exports.' },
      { iconImage: E + 'review.svg', title: 'File formats we accept', text: 'Open STL and PLY from any scanner, plus a completed Rx. No proprietary lock-in. Send what your system exports.' },
      { iconImage: E + 'shade.svg', title: 'Communicating shade', text: 'Send shade photos under D65 daylight with a tab in frame. Free try-in available for high-stakes aesthetic cases.' },
      { iconImage: E + 'support.svg', title: 'Direct technician support', text: 'Talk to the technician handling your case, not a call centre. Reach us by phone, email, or the portal chat.' },
    ],
    primaryButton: 'Start a Case',
    primaryButtonLink: '#start',
    secondaryButton: 'Read the FAQ',
    secondaryButtonLink: '/faq',
  },
  showCaseForm: true,
}

export const pageCases = {
  seo: { title: 'Dental Restoration Gallery | Al Najah Dental Lab UAE', description: 'See veneers, zirconia crowns, implant bridges, dentures and aligners made by Al Najah Dental Lab in Abu Dhabi.' },
  hero: {
    eyebrow: 'Our Craft',
    title: 'Precision you can see, case by case.',
    text: 'Recent restorations from across the lab.',
  },
  allFilter: 'All',
  _note: 'Filter buttons above the gallery. “category” must match the category of the case studies (Lists → Case studies).',
  filters: [
    { category: 'fixed', label: 'Fixed' },
    { category: 'implants', label: 'Implants' },
    { category: 'aesthetic', label: 'Aesthetic' },
    { category: 'removable', label: 'Removable' },
    { category: 'orthodontic', label: 'Orthodontic' },
  ],
  showCaseForm: true,
}

export const pageCaseStudy = {
  _note: 'Headings shared by every case-study page. Each case’s own text and photo are under Lists → Case studies.',
  backText: '← Back to case studies',
  overviewEyebrow: 'Case Overview',
  overviewTitle: 'Precision built around the patient.',
  overviewText: 'This representative case study demonstrates the collaborative planning, material control, and documented quality checks behind every Al Najah Dental Lab restoration.',
  factLabels: { restoration: 'Restoration', material: 'Material', workflow: 'Workflow', turnaround: 'Turnaround', shade: 'Shade' },
  challengeEyebrow: 'The Challenge',
  challengeTitle: 'Clinical brief',
  solutionEyebrow: 'Our Approach',
  solutionTitle: 'Laboratory solution',
  processEyebrow: 'Documented Workflow',
  processTitleHtml: 'From scan to final<br><i>with clarity at every step.</i>',
  processSteps: ['Case intake & clinical review', 'Digital design & clinician approval', 'Precision manufacturing', 'Characterization & finishing', 'Final quality control'],
  nextLabel: 'Next case study',
  notFoundTitle: 'Case study not found',
  notFoundText: 'This case may have been moved or removed. Please choose another one from the gallery.',
  showCaseForm: true,
}

export const pageFaq = {
  seo: { title: 'Dental Lab FAQ: Turnaround, Files & Pricing | Al Najah', description: 'Answers for clinicians on sending cases, scan files, turnaround times, materials, shade matching, delivery and remakes.' },
  hero: {
    eyebrow: 'FAQ',
    title: 'Questions, answered by master technicians.',
    textHtml: 'The most common things clinicians ask before their first case. If yours is not <br>here, reach out and we will respond within one business day.',
  },
  groups: [
    { title: 'Submitting Cases', questions: [
      { question: 'How do I submit a case?', answer: 'You can submit cases three ways: upload digital scans (STL/PLY) through our partner portal, send physical impressions via our daily courier route, or schedule a hand-delivery from our local team in Dubai, Riyadh, or Doha.' },
      { question: 'What files do you need with a digital scan?', answer: 'Please include open STL or PLY files, a completed prescription, bite registration, and shade photographs for aesthetic cases.' },
      { question: 'Do you accept open STL files from any scanner?', answer: 'Yes. We accept open STL and PLY files from all major intraoral scanner systems.' },
      { question: 'Can I send physical impressions if I do not have a scanner?', answer: 'Yes. Physical impressions can be collected through our courier route or delivered directly to the lab.' },
    ] },
    { title: 'Turnaround & Logistics', questions: [
      { question: 'What is your average turnaround time?', answer: 'Individual crown cases average three business days; full-arch and aesthetic cases typically take five to seven business days.' },
      { question: 'Do you offer same-day or next-day service?', answer: 'Rush service is available for suitable cases, subject to technical review and capacity.' },
      { question: 'How are completed cases delivered?', answer: 'Cases are sterile-packed and delivered to your clinic with a signed quality-control card.' },
    ] },
    { title: 'Materials & Quality', questions: [
      { question: 'What materials do you use?', answer: 'We use original-source certified systems including Ivoclar e.max, KATANA Zirconia, 3M Lava Plus, and Vita materials.' },
      { question: 'How is shade matching handled?', answer: 'Shade is verified under D65 daylight; high-stakes aesthetic cases can include photographs, custom shade guidance, and a try-in.' },
      { question: 'What quality control happens before delivery?', answer: 'Every case passes design, post-mill, and pre-dispatch quality checks before it leaves the lab.' },
    ] },
    { title: 'Pricing & Payment', questions: [
      { question: 'How is pricing structured?', answer: 'Pricing is based on restoration type, material, complexity, and turnaround requirements. Contact us for the current laboratory price list.' },
      { question: 'Do you offer credit terms?', answer: 'Credit terms may be arranged for approved clinic partners. Our team can discuss the available options with you.' },
      { question: 'What happens if a remake is needed?', answer: 'We review the case with your clinician, identify the cause, and agree the quickest appropriate remake path.' },
    ] },
  ],
  showCaseForm: true,
}

export const pageContact = {
  seo: { title: 'Contact Al Najah Dental Lab | Abu Dhabi, UAE', description: 'Call, WhatsApp or send a case request to Al Najah Dental Lab in Abu Dhabi. Open Sunday to Friday, 09:00 to 20:00.' },
  _note: 'Phone, WhatsApp, email, address and hours are under Clinic details.',
  hero: {
    eyebrow: 'Contact Us',
    title: 'Get in touch',
    textHtml: 'Reach out for a partnership conversation, a price list, or just to talk <br>through a tricky case. We respond fast.',
  },
  mapNoteTitle: 'Find Us',
  mapNoteHtml: 'Al Najah Dental Lab<br>Mr. Juma Mubarak Juma Salem Building,<br>9th floor, Abu Dhabi, United Arab Emirates.',
  directionsButton: 'Get Directions ↗',
  showCaseForm: true,
}

// ─── Lists ────────────────────────────────────────────────────────────────

const CP = '/assets/cases-page/'
const c = (id, category, categoryLabel, restoration, title, file, challenge, solution, material, workflow, turnaround, shade) =>
  ({ id, title, category, categoryLabel, image: CP + file, restoration, material, workflow, turnaround, shade, challenge, solution })

export const collectionCases = {
  _note: 'Each case study gets its own page at /case-study?case=<id>. They also fill the Gallery page and the moving photo strip on the home page.',
  items: [
    c('anterior-veneers', 'aesthetic', 'Aesthetic', '8 veneers', 'Anterior Lithium Disilicate Veneers', 'updated-anterior-20261006.webp', 'Create a brighter, more harmonious smile while preserving healthy tooth structure and the patient’s natural character.', 'Eight minimally prepared lithium disilicate veneers were digitally designed, pressed, and individually layered for controlled translucency.', 'Lithium disilicate', 'Digital scan · Pressed ceramic', '7 working days', 'BL3 / custom layering'),
    c('full-arch-zirconia', 'implants', 'Implants', '12 units', 'Single Full-Arch Zirconia, Screw-Retained - Cemented', 'updated-full-arch-20261006.webp', 'Restore a fully edentulous arch with stable function, cleansable contours, and natural-looking transition zones.', 'A verification-jig workflow and approved PMMA prototype informed a monolithic zirconia final with layered gingival characterization.', 'Multilayer zirconia', 'Scan bodies · CAD/CAM', '10 working days', 'A2 / gingival custom'),
    c('posterior-crowns', 'fixed', 'Fixed', '4 crowns', 'Anterior and Posterior Crown and Bridge', 'updated-posterior-20261006.webp', 'Deliver durable posterior restorations with reliable contacts and minimal chairside occlusal adjustment.', 'Four monolithic zirconia crowns were designed from a fully digital impression and finished with subtle external staining.', 'High-translucency zirconia', 'Intraoral scan · Milled', '4 working days', 'A3'),
    c('digital-denture', 'removable', 'Removable', 'Full dentures and partial', 'Full dentures and partial, orthodontic appliances', 'updated-denture-20261006.webp', 'Improve retention, phonetics, and facial support for a long-term denture wearer with an unstable existing prosthesis.', 'The approved digital try-in was carried through to a milled base and premium teeth, preserving the verified tooth position.', 'Milled PMMA base', 'Digital impression · Try-in', '8 working days', 'A2 / natural gingiva'),
    c('implant-bridge', 'implants', 'Implants', '6 units', 'Implant-Supported Bridge', 'updated-implant-bridge-20261006.webp', 'Replace a posterior span with passive implant fit and a cleansable emergence profile.', 'A screw-retained zirconia bridge was milled over a titanium interface and verified on a printed master model.', 'Zirconia / titanium', 'Scan body · Verification model', '8 working days', 'A2'),
    c('smile-design', 'aesthetic', 'Aesthetic', '10 veneers', 'Veneer Smile Design', 'updated-smile-design-20261006.webp', 'Correct proportion and incisal display while keeping the final result soft and age appropriate.', 'Facially driven planning, a printed mock-up, and ten hand-finished veneers translated the approved design into ceramic.', 'Lithium disilicate', 'DSD · Mock-up · Pressed', '9 working days', 'BL4'),
    c('layered-crowns', 'fixed', 'Fixed', '3 crowns', 'Layered Ceramic Crowns', 'updated-layered-crowns-20261006.webp', 'Match three anterior crowns to adjacent natural teeth with complex internal character.', 'Zirconia frameworks were cut back and layered by hand using clinical photography and a custom shade map.', 'Layered zirconia', 'Digital design · Hand layer', '7 working days', 'Custom shade map'),
    c('clear-aligners', 'orthodontic', 'Orthodontic', '24 stages', 'Clear Aligner Series', 'updated-aligner-20261006.webp', 'Resolve mild crowding and improve arch form through a conservative, staged movement plan.', 'A 24-stage setup with programmed attachments and two refinement checkpoints supported predictable tracking.', 'Multilayer aligner foil', 'Scan · Setup · 3D print', '6 working days', 'Clear'),
    c('maryland-bridge', 'fixed', 'Fixed', '1 pontic', 'Maryland Bridge Restoration', 'updated-maryland-20261006.webp', 'Replace a missing lateral incisor with a conservative solution and discreet palatal retention.', 'A single-wing zirconia framework was digitally positioned and layered to blend into the anterior smile line.', 'Layered zirconia', 'Digital scan · Milled', '6 working days', 'A1'),
    c('partial-framework', 'removable', 'Removable', 'Lower', 'Cast Partial Framework', 'updated-partial-20261006.webp', 'Provide stable bilateral support while maintaining a slim, comfortable lingual profile.', 'The cobalt-chrome framework was digitally surveyed, printed in resin, cast, finished, and fit-checked on the master model.', 'Cobalt chrome', 'Digital survey · Cast', '7 working days', 'Metal framework'),
    c('feldspathic-veneers', 'aesthetic', 'Aesthetic', '6 veneers', 'Feldspathic Layered Veneers', 'updated-veneers-20261006.webp', 'Close minor spaces and refine incisal form with the most conservative ceramic thickness possible.', 'Six refractory-die feldspathic veneers were layered for enamel-like depth with highly controlled margins.', 'Feldspathic ceramic', 'Wax-up · Refractory layer', '8 working days', 'A1 / translucent'),
    c('custom-abutments', 'implants', 'Implants', '2 abutments', 'Custom Titanium Abutments', 'updated-abutments-20261006.webp', 'Create ideal restorative support where implant angulation compromised the emergence path.', 'Two patient-specific titanium abutments were digitally designed with tissue-supporting contours and verified clearances.', 'Grade 5 titanium', 'Scan body · CAD/CAM', '5 working days', 'Titanium'),
  ],
}

/** Every CMS document and its built-in default. */
export const ALL_DEFAULTS = {
  'page:home': pageHome,
  'page:about': pageAbout,
  'page:services': pageServices,
  'page:technology': pageTechnology,
  'page:education': pageEducation,
  'page:cases': pageCases,
  'page:case-study': pageCaseStudy,
  'page:faq': pageFaq,
  'page:contact': pageContact,
  'collection:cases': collectionCases,
  'global:header': globalHeader,
  'global:footer': globalFooter,
  'global:case-form': globalCaseForm,
  'settings:site': settingsSite,
}
