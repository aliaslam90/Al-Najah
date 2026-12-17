// Page interactions (menu, reveals, sliders, FAQ, filters…), recovered from the production bundle.
import { initializeForms } from "../../forms.js";

export function initInteractions() {
  const e = window.matchMedia("(prefers-reduced-motion: reduce)"),
    s = document.querySelector(".menu"),
    r = document.querySelector(".links"),
    d = document.querySelector(".nav-wrap"),
    o = (a) => {
      (r.classList.toggle("mobile-open", a),
        s.setAttribute("aria-expanded", String(a)),
        s.setAttribute(
          "aria-label",
          a ? "Close navigation" : "Open navigation",
        ),
        (s.textContent = a ? s.dataset.closeLabel || "Close" : s.dataset.openLabel || "Menu"));
    };
  (s.addEventListener("click", () =>
    o(s.getAttribute("aria-expanded") !== "true"),
  ),
    document.addEventListener("click", (a) => {
      (!a.target.closest(".nav") ||
        (a.target.closest(".links a") &&
          !a.target.closest(".nav-dropdown-trigger"))) &&
        o(!1);
    }),
    document.addEventListener("keydown", (a) => {
      a.key === "Escape" &&
        s.getAttribute("aria-expanded") === "true" &&
        (o(!1), s.focus());
    }),
    window
      .matchMedia("(min-width: 1201px)")
      .addEventListener("change", () => o(!1)));
  const p = document.querySelector(".nav-dropdown");
  if (p) {
    const a = p.querySelector(".nav-dropdown-trigger"),
      t = (i) => {
        const n = i !== void 0 ? i : !p.classList.contains("open");
        (p.classList.toggle("open", n),
          a && a.setAttribute("aria-expanded", String(n)));
      };
    (a &&
      (a.addEventListener("click", (i) => {
        (window.innerWidth <= 900 || "ontouchstart" in window) &&
          (i.preventDefault(), t());
      }),
      a.addEventListener("keydown", (i) => {
        if (
          (i.key === "Enter" || i.key === " ") &&
          !p.classList.contains("open")
        ) {
          (i.preventDefault(), t(!0));
          const n = p.querySelector(".dropdown-item");
          n && n.focus();
        }
      })),
      document.addEventListener("click", (i) => {
        p.contains(i.target) || t(!1);
      }),
      document.addEventListener("keydown", (i) => {
        i.key === "Escape" &&
          p.classList.contains("open") &&
          (t(!1), a && a.focus());
      }),
      p.querySelectorAll(".dropdown-item").forEach((i) => {
        i.addEventListener("click", () => {
          (t(!1), o(!1));
        });
      }));
  }
  if (!e.matches && d) {
    let a = 0,
      t = !1;
    const i = 130;
    window.addEventListener(
      "scroll",
      () => {
        t ||
          ((t = !0),
          requestAnimationFrame(() => {
            const n = window.scrollY;
            (n > i
              ? (d.classList.toggle("nav-hidden", n > a && n > i * 2),
                d.classList.add("nav-scrolled"))
              : d.classList.remove("nav-hidden", "nav-scrolled"),
              (a = n),
              (t = !1));
          }));
      },
      { passive: !0 },
    );
  }
  document.querySelectorAll(".faq-question").forEach((a) => {
    a.addEventListener("keydown", (i) => {
      (i.key === "Enter" || i.key === " ") && (i.preventDefault(), a.click());
    });
    const t = document.getElementById(a.getAttribute("aria-controls"));
    ((t.inert = a.getAttribute("aria-expanded") !== "true"),
      a.addEventListener("click", () => {
        const i = a.getAttribute("aria-expanded") !== "true";
        (a.setAttribute("aria-expanded", String(i)),
          a.closest(".faq-item").classList.toggle("open", i),
          (t.inert = !i));
      }));
  });
  const w = document.querySelectorAll("[data-filter]");
  (document.querySelectorAll(".service-features li").forEach((a) => {
    const t = document.createElement("img");
    ((t.src = "/assets/icons/check.svg"),
      (t.className = "icon"),
      (t.alt = ""),
      (t.width = t.height = 14),
      a.prepend(t));
  }),
    document.querySelectorAll(".workflow .copy").forEach((a, t) => {
      const i = [
          "workflow-scan",
          "workflow-cad",
          "workflow-manufacturing",
          "workflow-finish",
        ][t],
        n = document.createElement("img");
      ((n.src = "/assets/icons/" + i + ".svg"),
        (n.className = "icon workflow-icon"),
        (n.alt = ""),
        (n.width = n.height = 20),
        a.prepend(n));
    }),
    w.forEach((a) => {
      (a.setAttribute("aria-pressed", String(a.classList.contains("selected"))),
        a.addEventListener("click", () => {
          (w.forEach((t) => {
            (t.classList.toggle("selected", t === a),
              t.setAttribute("aria-pressed", String(t === a)));
          }),
            document.querySelectorAll(".case-card").forEach((t) => {
              ((t.hidden =
                a.dataset.filter !== "all" &&
                t.dataset.category !== a.dataset.filter),
                !t.hidden &&
                  !e.matches &&
                  t.animate(
                    [
                      { opacity: 0, transform: "translateY(10px)" },
                      { opacity: 1, transform: "translateY(0)" },
                    ],
                    { duration: 240, easing: "ease-out" },
                  ));
            }));
        }));
    }),
    initializeForms());
  const E = document.querySelector("[data-partner-track]");
  if (E) {
    const a = [...E.children],
      t = a.length / 2;
    let i;
    const n = () => {
        (i?.cancel(),
          (i = E.animate(
            [
              { transform: "translateX(0)" },
              {
                transform: `translateX(-${a[t].offsetLeft - a[0].offsetLeft}px)`,
              },
            ],
            { duration: 42e3, iterations: 1 / 0, easing: "linear" },
          )));
      },
      h = E.parentElement;
    (h.addEventListener("mouseenter", () => i?.pause()),
      h.addEventListener("mouseleave", () => i?.play()),
      window.addEventListener("resize", n),
      n());
  }
  const g = document.querySelector("[data-test-card]");
  if (g) {
    const a = JSON.parse(g.dataset.testimonials || "[]");
    let t = 0,
      i = null;
    const n = (v) => {
        const [f, x, P, T] = a[t],
          D = () => {
            ((g.querySelector("[data-test-quote]").textContent = "“" + f + "”"),
              (g.querySelector("[data-test-name]").textContent = x),
              (g.querySelector("[data-test-place]").textContent = P),
              (g.querySelector("[data-test-initial]").textContent = T));
            const q = document.querySelector("[data-test-count]");
            (q && (q.textContent = t + 1 + " / " + a.length),
              document.querySelectorAll("[data-test-dot]").forEach((F, j) => {
                F.classList.toggle("active", j === t);
              }));
          };
        if (e.matches) return D();
        g.animate(
          [
            { opacity: 1, transform: "translateX(0)" },
            { opacity: 0, transform: `translateX(${v * 18}px)` },
          ],
          { duration: 150, easing: "ease-in" },
        ).finished.then(() => {
          (D(),
            g.animate(
              [
                { opacity: 0, transform: `translateX(${-v * 18}px)` },
                { opacity: 1, transform: "translateX(0)" },
              ],
              { duration: 260, easing: "ease-out" },
            ));
        });
      },
      h = () => {
        ((t = (t + 1) % a.length), n(1));
      },
      l = () => {
        ((t = (t - 1 + a.length) % a.length), n(-1));
      },
      c = () => {
        (clearInterval(i), (i = setInterval(h, 6e3)));
      },
      u = document.querySelector("[data-test-prev]"),
      m = document.querySelector("[data-test-next]");
    (u &&
      u.addEventListener("click", () => {
        (l(), c());
      }),
      m &&
        m.addEventListener("click", () => {
          (h(), c());
        }),
      document.querySelectorAll("[data-test-dot]").forEach((v) => {
        v.addEventListener("click", () => {
          const f = parseInt(v.dataset.testDot, 10);
          if (f === t) return;
          const x = f > t ? 1 : -1;
          ((t = f), n(x), c());
        });
      }),
      (i = setInterval(h, 6e3)),
      g.addEventListener("mouseenter", () => clearInterval(i)),
      g.addEventListener("mouseleave", c));
    let k = 0;
    (g.addEventListener(
      "touchstart",
      (v) => {
        k = v.changedTouches[0].screenX;
      },
      { passive: !0 },
    ),
      g.addEventListener(
        "touchend",
        (v) => {
          const f = v.changedTouches[0].screenX - k;
          Math.abs(f) > 40 && (f < 0 ? h() : l(), c());
        },
        { passive: !0 },
      ));
  }
  if (
    (document.querySelectorAll(".case-card").forEach((a) => {
      if (a.matches("a")) return;
      const t = document.createElement("button");
      ((t.className = "case-open"),
        (t.type = "button"),
        t.setAttribute(
          "aria-label",
          "View " + a.querySelector("h3").textContent,
        ),
        (t.innerHTML =
          '<img class="icon" src="/assets/icons/arrow.svg" alt="" width="16" height="16">'),
        a.append(t),
        t.addEventListener("click", () => {
          const i = document.createElement("dialog");
          i.className = "case-dialog";
          const n = a.querySelector("img").cloneNode(!0),
            h = document.createElement("h2");
          h.textContent = a.querySelector("h3").textContent;
          const l = document.createElement("button");
          ((l.className = "btn dialog-close"),
            (l.textContent = "Close"),
            l.addEventListener("click", () => i.close()),
            i.append(l, n, h),
            document.body.append(i),
            i.addEventListener("close", () => {
              (i.remove(), t.focus());
            }),
            i.addEventListener("click", (c) => {
              c.target === i && i.close();
            }),
            i.showModal());
        }));
    }),
    !e.matches &&
      window.matchMedia("(hover:hover)").matches &&
      document
        .querySelectorAll(".hp-pill, .order, .hp-outline, .ep-actions a")
        .forEach((a) => {
          (a.addEventListener("mousemove", (t) => {
            const i = a.getBoundingClientRect(),
              n = (t.clientX - i.left - i.width / 2) * 0.15,
              h = (t.clientY - i.top - i.height / 2) * 0.15;
            a.style.transform = `translate(${n}px,${h}px)`;
          }),
            a.addEventListener("mouseleave", () => {
              a.style.transform = "";
            }));
        }),
    !e.matches)
  ) {
    const a = document.querySelector(".hp-hero > img, .hp-hero > video");
    if (a) {
      let t = null;
      window.addEventListener(
        "scroll",
        () => {
          t ||
            (t = requestAnimationFrame(() => {
              const i = window.scrollY;
              (i < 1200 &&
                (a.style.transform = `scale(1.05) translateY(${i * 0.12}px)`),
                (t = null));
            }));
        },
        { passive: !0 },
      );
    }
  }
  if (
    (!e.matches &&
      window.matchMedia("(hover:hover)").matches &&
      document
        .querySelectorAll(".hp-case, .hp-gallery-grid > a, .hp-service-card")
        .forEach((a) => {
          (a.addEventListener("mousemove", (t) => {
            const i = a.getBoundingClientRect(),
              n = (t.clientX - i.left) / i.width - 0.5,
              h = (t.clientY - i.top) / i.height - 0.5;
            a.style.transform = `perspective(800px) rotateY(${n * 6}deg) rotateX(${-h * 6}deg) scale(1.01)`;
          }),
            a.addEventListener("mouseleave", () => {
              a.style.transform = "";
            }));
        }),
    !e.matches && "IntersectionObserver" in window)
  ) {
    const a = new IntersectionObserver(
        (l) => {
          l.forEach((c) => {
            c.isIntersecting &&
              (c.target.classList.add("revealed"), a.unobserve(c.target));
          });
        },
        { threshold: 0.06, rootMargin: "0px 0px 24px 0px" },
      ),
      t = [
        ".service-row",
        ".workflow",
        ".section-head",
        ".split",
        ".case-panel",
        ".home-page section",
        ".hp-stats",
        ".hp-foundation",
        ".hp-tech-grid",
        ".hp-case-grid",
        ".hp-service-grid",
        ".hp-workflow-grid",
        ".hp-benefit-grid",
        ".hp-choose",
        ".hp-logo-grid",
        ".hp-gallery-grid",
        ".hp-testimonials",
        ".hp-two-head",
        ".hp-section-head",
        ".hp-workflow-head",
        ".hp-choose-head",
        ".hp-possible",
        ".hp-promise",
        ".ap-hero",
        ".ap-story",
        ".ap-story-image",
        ".ap-story-copy",
        ".ap-principles",
        ".ap-principles-head",
        ".sp-hero",
        ".sp-row",
        ".tech-hero",
        ".tech-showcase-row",
        ".tech-stack",
        ".tech-process",
        ".tech-qc",
        ".tech-guidance",
        ".ep-hero",
        ".ep-steps",
        ".ep-include",
        ".ep-guidance",
        ".cases-hero",
        ".cases-archive",
        ".faq-hero",
        ".faq-group",
        ".contact-hero",
        ".contact-locations",
        ".footer-grid",
        ".case-panel .form",
      ];
    document.querySelectorAll(t.join(",")).forEach((l) => {
      (l.classList.add("reveal"), a.observe(l));
    });
    const i = [
        ".hp-tech-grid",
        ".hp-benefit-grid",
        ".hp-workflow-grid",
        ".hp-service-grid",
        ".hp-cap-grid",
        ".hp-logo-grid",
        ".hp-gallery-grid",
        ".hp-case-grid",
        ".hp-stats",
        ".ap-card-grid",
        ".ep-step-grid",
        ".ep-include-grid",
        ".ep-guidance-grid",
        ".tech-stack-grid",
        ".tech-steps",
        ".tech-qc-grid",
        ".tech-guidance-grid",
        ".hp-foundation-cards",
      ],
      n = new IntersectionObserver(
        (l) => {
          l.forEach((c) => {
            if (c.isIntersecting) {
              const u = c.target.children;
              for (let m = 0; m < u.length; m++)
                ((u[m].style.transitionDelay = `${m * 90}ms`),
                  u[m].classList.add("revealed"));
              n.unobserve(c.target);
            }
          });
        },
        { threshold: 0.05, rootMargin: "0px 0px 24px 0px" },
      );
    document.querySelectorAll(i.join(",")).forEach((l) => {
      const c = l.children;
      for (let u = 0; u < c.length; u++) c[u].classList.add("reveal-child");
      n.observe(l);
    });
    const h = document.querySelectorAll(".case-card");
    if (h.length) {
      const l = new IntersectionObserver(
        (c) => {
          c.forEach((u) => {
            u.isIntersecting &&
              (u.target.classList.add("revealed"), l.unobserve(u.target));
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px 24px 0px" },
      );
      h.forEach((c, u) => {
        (c.classList.add("reveal-child"),
          (c.style.transitionDelay = `${u * 60}ms`),
          l.observe(c));
      });
    }
    document
      .querySelectorAll(
        ".hp-foundation h2, .hp-choose-head h2, .hp-benefits h2, .hp-workflow h2, .hp-partners h2",
      )
      .forEach((l) => {
        (l.classList.add("reveal-text"), a.observe(l));
      });
  }
  if (
    (e.matches
      ? document.body.classList.add("page-loaded")
      : requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            document.body.classList.add("page-loaded");
          });
        }),
    !e.matches)
  ) {
    const a = document.querySelector(".hp-stats");
    if (a) {
      const t = a.querySelectorAll("strong"),
        i = Array.from(t).map((h) => h.textContent),
        n = new IntersectionObserver(
          (h) => {
            h.forEach((l) => {
              l.isIntersecting &&
                (n.unobserve(l.target),
                t.forEach((c, u) => {
                  const m = i[u],
                    k = m.match(/^([\d,.]+)(.*)$/);
                  if (!k) return;
                  const v = parseFloat(k[1].replace(/,/g, "")),
                    f = k[2],
                    x = m.includes("K"),
                    P = 1800,
                    T = performance.now(),
                    D = (q) => {
                      const F = q - T,
                        j = Math.min(F / P, 1),
                        U = 1 - Math.pow(1 - j, 3);
                      let R = Math.round(U * v);
                      (x
                        ? (c.textContent = R + f)
                        : (c.textContent = R.toLocaleString() + f),
                        j < 1 && requestAnimationFrame(D));
                    };
                  requestAnimationFrame(D);
                }));
            });
          },
          { threshold: 0.3 },
        );
      n.observe(a);
    }
  }
  if (!e.matches) {
    const a = document.createElement("div");
    ((a.className = "scroll-progress"),
      document.body.prepend(a),
      window.addEventListener(
        "scroll",
        () => {
          const t = document.documentElement.scrollHeight - window.innerHeight,
            i = t > 0 ? (window.scrollY / t) * 100 : 0;
          a.style.width = i + "%";
        },
        { passive: !0 },
      ));
  }
  !e.matches &&
    window.matchMedia("(hover:hover)").matches &&
    document.querySelectorAll(".hp-choose, .hp-hero").forEach((a) => {
      const t = document.createElement("div");
      ((t.className = "cursor-glow"),
        (a.style.position = a.style.position || "relative"),
        a.append(t),
        a.addEventListener("mousemove", (i) => {
          const n = a.getBoundingClientRect();
          ((t.style.left = i.clientX - n.left + "px"),
            (t.style.top = i.clientY - n.top + "px"),
            (t.style.opacity = "1"));
        }),
        a.addEventListener("mouseleave", () => {
          t.style.opacity = "0";
        }));
    });
}
const V = "/assets/hero-web-CRLsv-6o.mp4",
  N = "/assets/home/",
  $ = (e, s = "") => `<img src="${N}${e}" alt="${s}">`,
  b =
    '<svg class="hp-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M5 19L19 5M5 5H19V19" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" stroke-linejoin="miter"/></svg>',
  O = (e) => `case-study.html?case=${e}`,
  H = [
    [
      "424-2494-img-svg1.svg",
      "Intraoral Scanning",
      "Open-system digital impressions with sub-micron accuracy from any major scanner.",
    ],
    [
      "424-2494-img-svg2.svg",
      "Digital Design",
      "Restorations designed by senior technicians in Software with full version control.",
    ],
    [
      "424-2494-img-svg3.svg",
      "CAD/CAM",
      "End-to-end computer-aided design and manufacturing for consistent, repeatable results.",
    ],
    [
      "424-2494-img-svg4.svg",
      "Milling Technologies",
      "Six-axis wet and dry milling across zirconia, titanium, and PMMA.",
    ],
    [
      "424-2494-img-svg5.svg",
      "3D Printing",
      "In-house printing of models, surgical guides, and try-ins often overnight.",
    ],
  ],
  X = [
    [
      "updated-anterior-20261006.webp",
      "Aesthetic",
      "Anterior Lithium Disilicate Veneers",
      "anterior-veneers",
    ],
    [
      "updated-full-arch-20261006.webp",
      "Implant",
      "Single Full-Arch Zirconia, Screw-Retained - Cemented",
      "full-arch-zirconia",
    ],
    [
      "updated-posterior-20261006.webp",
      "Restorative",
      "Anterior and Posterior Crown and Bridge",
      "posterior-crowns",
    ],
    [
      "updated-denture-20261006.webp",
      "Removable",
      "Full dentures and partial, orthodontic appliances",
      "digital-denture",
    ],
  ],
  G = [
    [
      "Fixed",
      "Prosthetics",
      "Crowns, bridges, and inlays crafted with precision for lasting aesthetics and function.",
    ],
    [
      "Removable Prosthetics",
      "",
      "Complete and partial dentures designed for comfort, fit, and natural appearance.",
    ],
    [
      "Implant Solutions",
      "",
      "Custom abutments, screw-retained crowns, and implant-supported bridges.",
    ],
    [
      "Aesthetic and Cosmetic",
      "",
      "Veneers, smile design, and layered restorations for exceptional cosmetic results.",
    ],
    [
      "Orthodontic Appliances",
      "",
      "Retainers, aligners, and functional appliances fabricated to specification.",
    ],
  ],
  J = [
    [
      "424-2716-img-svg.svg",
      "Scan",
      "Upload an intraoral scan or send an impression. Open STL from any major scanner.",
    ],
    [
      "424-2716-img-svg1.svg",
      "Design",
      "A senior designer drafts the restoration in software.",
    ],
    [
      "424-2716-img-svg2.svg",
      "Approval",
      "Review the design and sign off or request adjustments before we manufacture.",
    ],
    [
      "424-2716-img-svg3.svg",
      "Manufacturing",
      "Six-axis milling, 3D printing, layering, and three documented QC checkpoints.",
    ],
    [
      "424-2716-img-svg4.svg",
      "Delivery",
      "Sterile-packed delivery to your clinic, with follow-up after seating.",
    ],
  ],
  Z = [
    "Professional Technicians",
    "Expert Implant and Full Arch Solutions",
    "Premium Certified Materials",
    "Multi Stage Quality Assurance",
    "Predictable Turnaround Times",
    "Advanced Cases",
    "Personalized Communication",
  ],
  K = [
    [
      "424-2862-img-svg.svg",
      "Precision",
      "Every restoration is measured, checked, and re-checked before it leaves the lab.",
    ],
    [
      "424-2862-img-svg1.svg",
      "Reliability",
      "Consistent turnaround times you can build a patient schedule around.",
    ],
    [
      "424-2862-img-svg2.svg",
      "Innovation",
      "Continuous investment in digital scanning, design, and manufacturing technology.",
    ],
    [
      "424-2862-img-svg3.svg",
      "Accountability",
      "A named point of contact for every doctor, and full traceability on every case.",
    ],
  ],
  _ = [
    [
      "updated-implant-bridge-20261006.webp",
      "Implant Solutions",
      "full-arch-zirconia",
    ],
    [
      "updated-denture-20261006.webp",
      "Fixed and Removable Prosthetic",
      "digital-denture",
    ],
    [
      "updated-smile-design-20261006.webp",
      "Aesthetic & Cosmetic",
      "smile-design",
    ],
    [
      "updated-layered-crowns-20261006.webp",
      "Digital Dentistry",
      "layered-crowns",
    ],
  ],
  S = [
    [
      "The precision of their zirconia restorations is unmatched. We rarely need chairside adjustments, which saves us significant time and keeps our patients delighted.",
      "Dr. Ahmed",
      "Dubai Premier Dental · Dubai, UAE",
      "A",
    ],
    [
      "Every case arrives beautifully finished and on schedule. Their technicians communicate clearly and solve complex details before they ever reach the chair.",
      "Dr. Sara",
      "Gulf Smile Clinic · Abu Dhabi, UAE",
      "S",
    ],
    [
      "Their digital workflow gives our team confidence. Design approvals are fast, predictable, and genuinely collaborative.",
      "Dr. Omar",
      "Pearl Dental Centre · Doha, Qatar",
      "O",
    ],
    [
      "Al Najah Dental Lab has become a trusted extension of our clinic, delivering precise work, thoughtful support, and remarkable consistency.",
      "Dr. Lina",
      "The Dental Studio · Manama, Bahrain",
      "L",
    ],
  ],
  I = [
    ["partner-datron.png", "Datron"],
    ["partner-dynamic.png", "Dynamic Abutment Solutions"],
    ["partner-ivoclar.png", "Ivoclar"],
    ["partner-vita.png", "Vita"],
    ["partner-zirkonzahn.png", "Zirkonzahn"],
    ["partner-zircon.png", "Zircon Medical Equipment"],
    ["partner-dentium.png", "Dentium"],
  ];
