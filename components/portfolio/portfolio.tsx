"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  ArrowRight,
  MessageCircle,
  Plus,
  Minus,
  Menu,
  X,
  Mail,
  Linkedin,
} from "lucide-react";
import {
  caseStudies,
  focusAreas,
  employers,
  personalProjects,
  recentPrototypes,
} from "./content";

function ProjectDrawing({ type }: { type: string }) {
  return (
    <svg
      viewBox="0 0 480 300"
      aria-hidden="true"
      fill="none"
      className="project-drawing"
    >
      <g stroke="currentColor" strokeWidth="1.1">
        {type === "evtol" ? (
          <g>
            <path d="M70 208H406M105 223H377" opacity=".25" />
            <path
              d="M152 153C172 123 218 122 270 136L325 168 363 178 355 189H183L130 174 152 153Z"
              fill="currentColor"
              fillOpacity=".05"
            />
            <path d="M207 135L199 162H291L265 142M233 134V162M196 183L181 207M305 184L320 207M150 155L133 109M167 153L199 104M288 155L303 109M312 164L359 123M104 109H164M169 104H229M273 109H333M329 123H389" />
            <ellipse cx="133" cy="109" rx="38" ry="6" />
            <ellipse cx="199" cy="104" rx="38" ry="6" />
            <ellipse cx="303" cy="109" rx="38" ry="6" />
            <ellipse cx="359" cy="123" rx="38" ry="6" />
            <path d="M120 242H368M120 236V248M368 236V248" opacity=".35" />
          </g>
        ) : type === "engine" ? (
          <g>
            <ellipse cx="173" cy="149" rx="69" ry="88" />
            <ellipse cx="173" cy="149" rx="54" ry="72" />
            <ellipse cx="173" cy="149" rx="14" ry="20" />
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                d="M173 127Q187 101 180 79"
                transform={`rotate(${i * 30} 173 149)`}
              />
            ))}
            <path d="M173 61L331 81Q373 98 373 149Q373 200 331 217L173 237M226 63Q283 148 226 233M262 71Q316 149 262 229M302 78Q344 149 302 222" />
            <path d="M284 61V36H370M302 237V262H382M85 149H45" opacity=".5" />
            <circle cx="370" cy="36" r="3" />
            <circle cx="382" cy="262" r="3" />
          </g>
        ) : (
          <g>
            <rect
              x="198"
              y="109"
              width="91"
              height="81"
              rx="5"
              fill="currentColor"
              fillOpacity=".05"
            />
            <rect x="60" y="57" width="66" height="46" rx="3" />
            <rect x="60" y="202" width="66" height="46" rx="3" />
            <rect x="356" y="57" width="66" height="46" rx="3" />
            <rect x="356" y="202" width="66" height="46" rx="3" />
            <path d="M126 80H158V133H198M126 225H158V165H198M289 133H324V80H356M289 165H324V225H356M221 135H267M221 148H257M221 161H248" />
            <circle cx="158" cy="133" r="3" />
            <circle cx="324" cy="165" r="3" />
          </g>
        )}
      </g>
    </svg>
  );
}

export function Portfolio() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeFocus, setActiveFocus] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const nav = [
    ["Work", "#work"],
    ["Experience", "#experience"],
    ["Outside work", "#outside-work"],
  ];

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner wrap">
          <a
            className="wordmark"
            href="#"
            aria-label="Rohith Ejjaparapu, back to top"
          >
            rohith<span>.</span>
          </a>
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <a
            className="header-contact"
            href="#contact"
            onClick={(event) => {
              const contact = document.getElementById("contact");
              if (!contact) return;
              event.preventDefault();
              contact.scrollIntoView({ behavior: "instant", block: "start" });
              contact.focus({ preventScroll: true });
              window.history.replaceState(null, "", "#contact");
            }}
          >
            Let’s talk <ArrowUpRight size={16} />
          </a>
          <button
            className="menu-toggle"
            onClick={() => setMenuOpen(!menuOpen)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setMenuOpen(false);
            }}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls={menuOpen ? "mobile-nav" : undefined}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        {menuOpen && (
          <nav
            id="mobile-nav"
            className="mobile-nav wrap"
            aria-label="Mobile navigation"
          >
            {[...nav, ["Contact", "#contact"]].map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)}>
                {label}
                <ArrowUpRight size={16} />
              </a>
            ))}
          </nav>
        )}
      </header>

      <main id="main">
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-topline">
            <span className="eyebrow">
              <span className="status-dot" /> ROHITH EJJAPARAPU
            </span>
            <span className="hero-location">
              BENGALURU, INDIA / OPEN TO THE WORLD
            </span>
          </div>
          <div className="hero-grid">
            <div className="hero-copy">
              <p className="hero-role">
                ACCOUNT MANAGEMENT · CONSULTING · PRODUCT
              </p>
              <h1 id="hero-title">
                From business strategy
                <br className="desktop-break" /> to <em>customer outcomes.</em>
              </h1>
              <p className="hero-intro">
                I’m Rohith Ejjaparapu, a Solutions Lead with a background in
                aerospace engineering and international management. I work
                across account management, consulting, and product development.
                My work includes shaping strategy, building AI use cases, and
                leading teams through delivery.
              </p>
              <p className="hero-aside">
                I like a good strategy presentation. I like seeing it work in
                practice even more.
              </p>
            </div>
            <div className="hero-visual hero-profile">
              <Image
                src="/rohith-introduction.webp"
                alt="Rohith Ejjaparapu outside a modern industrial building"
                width={1500}
                height={2000}
                sizes="(max-width: 600px) 90vw, 440px"
                className="hero-portrait"
                priority
              />
            </div>
          </div>
          <div className="hero-bottom sector-experience">
            <p>SECTOR EXPERIENCE</p>
            <div>
              <strong>
                Aviation · Aerospace & defense · Automotive · Discrete
                manufacturing · Energy
              </strong>
              <span>Across manufacturing and aftermarket operations.</span>
            </div>
          </div>
        </section>

        <section
          id="approach"
          className="section wrap approach"
          aria-labelledby="approach-title"
        >
          <div className="section-heading">
            <p className="eyebrow">01 / HOW I WORK</p>
            <h2 id="approach-title">
              Business understanding.
              <br />
              Practical delivery.
            </h2>
            <p>
              Three connected areas of work, with the same objective: turning
              customer priorities into results.
            </p>
          </div>
          <div
            className="focus-tabs"
            role="tablist"
            aria-label="Areas of experience"
          >
            {focusAreas.map((item, i) => (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={`tab-${item.id}`}
                role="tab"
                aria-selected={i === activeFocus}
                aria-controls={`panel-${item.id}`}
                tabIndex={i === activeFocus ? 0 : -1}
                onClick={() => setActiveFocus(i)}
                onKeyDown={(event) => {
                  let next = i;
                  if (event.key === "ArrowRight")
                    next = (i + 1) % focusAreas.length;
                  else if (event.key === "ArrowLeft")
                    next = (i + focusAreas.length - 1) % focusAreas.length;
                  else if (event.key === "Home") next = 0;
                  else if (event.key === "End") next = focusAreas.length - 1;
                  else return;
                  event.preventDefault();
                  setActiveFocus(next);
                  tabRefs.current[next]?.focus();
                }}
              >
                {item.label}
                <ArrowUpRight size={17} />
              </button>
            ))}
          </div>
          {focusAreas.map((focus, index) => (
            <div
              key={focus.id}
              className="focus-panel"
              hidden={index !== activeFocus}
              role="tabpanel"
              id={`panel-${focus.id}`}
              aria-labelledby={`tab-${focus.id}`}
              tabIndex={0}
            >
              <div className="focus-intro">
                <h3>{focus.headline}</h3>
                <p>{focus.description}</p>
              </div>
              <div className="focus-evidence">
                {focus.evidence.map(([heading, description]) => (
                  <div key={heading}>
                    <h4>{heading}</h4>
                    <p>{description}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section
          id="work"
          className="section work-section"
          aria-labelledby="work-title"
        >
          <div className="wrap">
            <div className="section-heading split-heading">
              <div>
                <p className="eyebrow">02 / SELECTED WORK</p>
                <h2 id="work-title">
                  Selected client
                  <br />
                  engagements.
                </h2>
              </div>
              <p>
                Projects across aviation, automotive, and manufacturing.
                <br />
                Client names are kept private.
              </p>
            </div>
            <div className="case-grid">
              {caseStudies.map((study) => (
                <article className="case-card" key={study.number}>
                  <div className={`case-visual ${study.visual}`}>
                    <div className="case-visual-meta">
                      <span>{study.number} / FIELD NOTES</span>
                      <span>{study.client}</span>
                    </div>
                    <ProjectDrawing type={study.visual} />
                    <div className="case-visual-bottom">
                      {study.visual === "evtol"
                        ? "ADVANCED AIR MOBILITY"
                        : study.visual === "ai"
                          ? "AI & AFTERSALES"
                          : "CONNECTED OPERATIONS"}
                      <span>↗</span>
                    </div>
                  </div>
                  <div className="case-copy">
                    <p className="eyebrow">{study.category}</p>
                    <h3>{study.title}</h3>
                    <p>{study.intro}</p>
                    <details className="case-details">
                      <summary>
                        Inside the project{" "}
                        <span className="expand-icon">
                          <Plus size={18} />
                        </span>
                        <span className="collapse-icon">
                          <Minus size={18} />
                        </span>
                      </summary>
                      <div className="case-expanded">
                        <h4>The problem</h4>
                        <p>{study.problem}</p>
                        <h4>My contribution</h4>
                        <p>{study.work}</p>
                        <h4>What changed</h4>
                        <p>{study.result}</p>
                        <ul className="tags">
                          {study.tags.map((tag) => (
                            <li key={tag}>{tag}</li>
                          ))}
                        </ul>
                      </div>
                    </details>
                  </div>
                </article>
              ))}
            </div>
            <div className="experiments" id="personal-projects">
              <div className="experiments-heading">
                <p className="eyebrow">PERSONAL PROJECTS</p>
                <h3>
                  Curiosity, put
                  <br />
                  to work.
                </h3>
                <p>
                  Independent projects in aviation, sports analytics, hardware,
                  and everyday planning. Occasionally, the customer is me. That makes the
                  feedback unusually direct.
                </p>
              </div>
              <div className="experiment-list">
                {recentPrototypes.map((project, index) => (
                  <article className="recent-prototype" key={project.title}>
                    <span className="experiment-number">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h4>{project.title}</h4>
                      <p>{project.description}</p>
                      <details className="project-note">
                        <summary>About the prototype <Plus size={17} /></summary>
                        <div><p>{project.detail}</p></div>
                      </details>
                      <a className="prototype-action" href={project.href} target="_blank" rel="noopener noreferrer">
                        {project.action} <ArrowUpRight size={17} />
                      </a>
                      <span className="mini-link">{project.label}</span>
                    </div>
                  </article>
                ))}
                {personalProjects.slice(0, 2).map((project, index) => (
                  <a
                    key={project.title}
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="experiment-number">
                      {String(index + 4).padStart(2, "0")}
                    </span>
                    <div>
                      <h4>
                        {project.title}
                        <ArrowUpRight size={20} />
                      </h4>
                      <p>{project.description}</p>
                      <span className="mini-link">
                        PERSONAL PROJECT · WATCH WALKTHROUGH
                      </span>
                    </div>
                  </a>
                ))}
                <article className="touch-grass-project">
                  <span className="experiment-number">06</span>
                  <div>
                    <h4>Touch Grass</h4>
                    <p>
                      A personal focus-device prototype pairing an NFC tag, a
                      3D-printed enclosure, and an iPhone app to manage
                      distracting apps. A small physical reminder that not every
                      notification deserves a meeting.
                    </p>
                    <details className="project-note">
                      <summary>
                        About the prototype <Plus size={17} />
                      </summary>
                      <div>
                        <Image
                          src="/touch-grass.webp"
                          alt="3D design preview of the green Touch Grass NFC enclosure with a fingerprint design"
                          width={1000}
                          height={1000}
                          sizes="(max-width: 600px) 85vw, 400px"
                        />
                        <p>
                          Designed around a tap-to-toggle interaction using
                          Apple Shortcuts and Screen Time. The project includes
                          the iOS app and a custom enclosure for the NFC tag.
                          Shown here: a 3D preview of the enclosure design.
                        </p>
                      </div>
                    </details>
                    <span className="mini-link">
                      PERSONAL PROJECT · HARDWARE & iOS PROTOTYPE
                    </span>
                  </div>
                </article>
                {personalProjects.slice(2).map((project, index) => (
                  <a
                    key={project.title}
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="experiment-number">
                      {String(index + 7).padStart(2, "0")}
                    </span>
                    <div>
                      <h4>
                        {project.title}
                        <ArrowUpRight size={20} />
                      </h4>
                      <p>{project.description}</p>
                      <span className="mini-link">
                        PERSONAL PROJECT · WATCH WALKTHROUGH
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          id="experience"
          className="section wrap experience"
          aria-labelledby="experience-title"
        >
          <div className="section-heading">
            <p className="eyebrow">03 / EXPERIENCE & BACKGROUND</p>
            <h2 id="experience-title">Where I’ve worked.</h2>
          </div>
          <div className="employer-list">
            {employers.map((employer) => (
              <article className="employer" key={employer.company}>
                <div className="employer-heading">
                  <h3>{employer.company}</h3>
                  <p>{employer.context}</p>
                </div>
                <div className="employer-stints">
                  {employer.stints.map((stint) => (
                    <div className="stint" key={stint.period}>
                      <div className="stint-meta">
                        <span className="career-date">
                          <span
                            className={
                              stint.current ? "status-dot" : "timeline-dot"
                            }
                          />
                          {stint.period}
                        </span>
                        {stint.current && (
                          <span className="current-label">CURRENT</span>
                        )}
                      </div>
                      <h4>{stint.role}</h4>
                      <p>{stint.summary}</p>
                      <details>
                        <summary>
                          Role details <Plus size={16} />
                        </summary>
                        <ul>
                          {stint.details.map((detail) => (
                            <li key={detail}>{detail}</li>
                          ))}
                        </ul>
                      </details>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
          <div className="career-background">
            <div>
              <p className="eyebrow">EDUCATION & EARLY CAREER</p>
              <p>
                I started with aerospace engineering and aviation software.
                Consulting broadened that into manufacturing, technology
                strategy, and account ownership. Across those roles, I’ve worked
                with both the people choosing a system and the people who need
                to use it.
              </p>
            </div>
            <div className="education">
              <div>
                <span>2019 - 2021</span>
                <h3>MBA, International Management</h3>
                <p>University of Roehampton / EU Business School</p>
                <p>London & Munich</p>
              </div>
              <div>
                <span>2011 - 2015</span>
                <h3>B.Tech, Aerospace Engineering</h3>
                <p>Hindustan University</p>
                <p>Chennai</p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="outside-work"
          className="section outside-section"
          aria-labelledby="outside-title"
        >
          <div className="wrap">
            <div className="section-heading">
              <p className="eyebrow">04 / OUTSIDE WORK</p>
              <h2 id="outside-title">
                There’s more to me
                <br />
                than the day job.
              </h2>
            </div>
            <article className="fitness-feature">
              <div className="fitness-photo">
                <Image
                  src="/rohith-fitness.webp"
                  alt="Rohith posing during a fitness photoshoot"
                  width={2000}
                  height={1333}
                  sizes="(max-width: 800px) 90vw, 650px"
                />
              </div>
              <div className="fitness-story">
                <p className="eyebrow">HOW I GOT HERE / FITNESS</p>
                <h3>
                  Consistency,
                  <br />
                  one session at a time.
                </h3>
                <p>
                  I went from 89 kg to 60 kg and built a six-pack. That
                  transformation made training a central part of my life. I’m
                  now preparing for an ICN natural bodybuilding competition in
                  2027.
                </p>
                <p>
                  The work is in the routine: training consistently, tracking
                  nutrition, and taking care of my body. Progress takes
                  patience. Unfortunately, the weights have never accepted ‘a
                  busy week’ as a substitute for showing up.
                </p>
                <div className="fitness-milestones">
                  <div>
                    <strong>89 → 60 kg</strong>
                    <span>MY FITNESS TRANSFORMATION</span>
                  </div>
                  <div>
                    <strong>ICN · 2027</strong>
                    <span>MY NEXT COMPETITION GOAL</span>
                  </div>
                </div>
                <a
                  className="text-link"
                  href="https://www.youtube.com/watch?v=PR9-Q1K3dGI"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Watch my fitness journey <ArrowUpRight size={17} />
                </a>
              </div>
            </article>
            <div className="hobby-grid">
              <article className="lego-story">
                <Image
                  src="/lego-iron-man.webp"
                  alt="Rohith’s Lego Iron Man build with its matching minifigure"
                  width={1200}
                  height={1600}
                  sizes="(max-width: 600px) 90vw, 400px"
                />
                <div>
                  <p className="eyebrow">LEGO BUILDING</p>
                  <h3>
                    Some projects come
                    <br />
                    with better instructions.
                  </h3>
                  <p>
                    I enjoy the patience and precision of a Lego build:
                    individual pieces becoming something tangible, one step at a
                    time. This Iron Man is one of mine. Scope changes are
                    refreshingly rare.
                  </p>
                </div>
              </article>
              <article className="sports-story">
                <p className="eyebrow">SPORTS & WRITING</p>
                <h3>
                  A different kind
                  <br />
                  of analysis.
                </h3>
                <p>
                  I follow sport and write about the moments and stories that
                  don’t always make the headlines. Curiosity still does most of
                  the work; the opinions are slightly less diplomatic.
                </p>
                <a
                  className="text-link"
                  href="https://drrhodium.substack.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read my sports writing <ArrowUpRight size={17} />
                </a>
              </article>
            </div>
          </div>
        </section>

        <section
          id="contact"
          tabIndex={-1}
          className="contact-section wrap"
          aria-labelledby="contact-title"
        >
          <p className="eyebrow">
            <span className="status-dot" /> OPEN TO THE RIGHT OPPORTUNITY
          </p>
          <div className="contact-grid">
            <div>
              <h2 id="contact-title">
                Have a role
                <br />
                in mind?
                <br />
                <em>Let’s talk.</em>
              </h2>
              <p>
                I’m exploring opportunities in account management, consulting,
                and product. For a conversation about a role or a copy of my
                résumé, please get in touch.
              </p>
              <p className="contact-location">
                Based in Bengaluru. Open to remote work and international
                relocation.
              </p>
            </div>
            <div className="contact-links">
              <a
                className="contact-email"
                href="mailto:rohithejjaparapu@gmail.com"
              >
                <Mail size={22} />
                <span>
                  Email me<small>rohithejjaparapu@gmail.com</small>
                </span>
                <ArrowUpRight size={23} />
              </a>
              <a
                href="https://www.linkedin.com/in/rohithejjaparapu/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Linkedin size={20} />
                <span>Connect on LinkedIn</span>
                <ArrowUpRight size={20} />
              </a>
              <a
                href="https://wa.me/919500941889"
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={20} />
                <span>Message me on WhatsApp</span>
                <ArrowUpRight size={20} />
              </a>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer wrap">
        <a className="wordmark" href="#">
          rohith<span>.</span>
        </a>
        <p>© {new Date().getFullYear()} Rohith Ejjaparapu</p>
        <a href="#">
          Back to top <ArrowRight size={14} className="back-arrow" />
        </a>
      </footer>
    </>
  );
}
