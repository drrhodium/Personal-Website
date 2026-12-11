'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { caseStudies, focusAreas } from '../portfolio/content';
import { projects, work, SPORTS_WRITING } from './content';
import { ProjectDrawing } from '../portfolio/project-drawing';
import type { Section, HoverHint } from './scene';
import { createSound } from './sound';
import './hangar.css';

type SceneApi = ReturnType<typeof import('./scene').createScene>;

const sections: { id: Section; label: string; code: string }[] = [
  { id: 'about', label: 'About me', code: '01' },
  { id: 'experience', label: 'Work experience', code: '02' },
  { id: 'clients', label: 'Client engagements', code: '03' },
  { id: 'projects', label: 'Personal projects', code: '04' },
  { id: 'fitness', label: 'Fitness journey', code: '05' },
  { id: 'hobbies', label: 'Hobbies', code: '06' },
  { id: 'contact', label: "Let's talk", code: '07' },
];
const headerNav: { id: Section; label: string }[] = [
  { id: 'about', label: 'About' }, { id: 'experience', label: 'Work' }, { id: 'projects', label: 'Projects' },
  { id: 'fitness', label: 'Outside work' }, { id: 'contact', label: 'Contact' },
];
// What the form's boxes say for each section. Counts are filled in from the content itself.
const formMeta: Record<Section, { type: string; priority: string; entries: string }> = {
  about: { type: 'PROFILE', priority: 'START HERE', entries: `${focusAreas.length} focus areas` },
  experience: { type: 'CAREER RECORD', priority: 'ROUTINE', entries: `${work.length} employers` },
  clients: { type: 'CASE FILES', priority: 'ROUTINE', entries: `${caseStudies.length} engagements` },
  projects: { type: 'SIDE PROJECTS', priority: 'ROUTINE', entries: `${projects.length} builds` },
  fitness: { type: 'OFF DUTY', priority: 'ROUTINE', entries: '1 log' },
  hobbies: { type: 'OFF DUTY', priority: 'ROUTINE', entries: '1 build' },
  contact: { type: 'OPEN CHANNEL', priority: 'ANY TIME', entries: '3 lines' },
};
const printed = () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
// A small airliner seen from above, nose to the right. It flies the loading track here and on the desk monitor.
const PLANE = 'M46 20c0 1.4-1.6 2.5-4 2.5H28L15 38h-5l9-15.5H9L5 29H1.5L4.2 21.5 3 20l1.2-1.5L1.5 11H5l4 6.5h10L10 2h5l13 15.5h14c2.4 0 4 1.1 4 2.5z';
const CLOSE_MS = 380;
const BASE_TITLE = 'Rohith Ejjaparapu';
/** Each section has an address (#work-experience) so it can be linked to, and the tab says where you are. */
const slug = (id: Section) => sections.find(s => s.id === id)!.label.toLowerCase().replace(/'/g, '').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
let homeTitle = '';
function address(id: Section | null) {
  if (typeof window === 'undefined') return;
  try { window.history.replaceState(null, '', id ? `#${slug(id)}` : window.location.pathname + window.location.search); } catch { /* embedded previews may refuse */ }
  if (!homeTitle) homeTitle = document.title;      // the site's own title, from app/layout.tsx
  document.title = id ? `${sections.find(s => s.id === id)!.label} \u00b7 ${BASE_TITLE}` : homeTitle;
}

export default function Hangar() {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<SceneApi | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const state = useRef({ active: null as Section | null, expanded: false, ready: false });
  const sound = useRef<ReturnType<typeof createSound> | null>(null);

  const [active, setActive] = useState<Section | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [closing, setClosing] = useState(false);
  const [ready, setReady] = useState(false);
  const [booted, setBooted] = useState(false);
  const [error, setError] = useState(false);
  const [progress, setProgress] = useState(0);
  const [hint, setHint] = useState<HoverHint>(null);
  const [project, setProject] = useState(0);
  const [client, setClient] = useState(0);
  const [touched, setTouched] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  // Two card designs: the maintenance form (default) and the earlier ruled paper, kept at ?card=paper for comparison.
  const [cardStyle, setCardStyle] = useState<'form' | 'paper'>('form');
  useEffect(() => { if (new URLSearchParams(window.location.search).get('card') === 'paper') setCardStyle('paper'); }, []);
  state.current = { active, expanded, ready };

  const open = useCallback((id: Section) => {
    window.clearTimeout(closeTimer.current);
    if (!state.current.expanded) returnFocus.current = document.activeElement as HTMLElement;
    const anchor = api.current?.paperAnchor?.();
    if (!state.current.expanded || state.current.active !== id) sound.current?.play('paper');
    setOrigin(anchor ?? null); setHint(null); setClosing(false); setActive(id); setExpanded(true);
    api.current?.focus(id);
    address(id);
  }, []);

  const close = useCallback((restoreFocus = true) => {
    if (!state.current.expanded) return;
    setClosing(true); api.current?.focus(null); sound.current?.play('down');
    if (restoreFocus) address(null);
    window.clearTimeout(closeTimer.current);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimer.current = window.setTimeout(() => { setExpanded(false); setClosing(false); if (restoreFocus) returnFocus.current?.focus?.(); }, reduced ? 0 : CLOSE_MS);
  }, []);

  const choose = useCallback((id: Section) => {
    setHint(null); setIndexOpen(false);
    const s = state.current;
    if (!s.ready || !api.current) { open(id); return; }           // no 3D yet, or none at all: just read
    if (s.expanded && s.active === id) return;
    if (s.expanded) close(false);                                 // the open card goes back to the desk first
    setActive(id);
    api.current.load(id);                                         // the scene answers with opened(id)
  }, [open, close]);

  const reset = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setHint(null); setIndexOpen(false); setExpanded(false); setClosing(false); setActive(null);
    address(null);
    api.current?.eject();
  }, []);

  const toggleSound = useCallback(() => {
    if (!sound.current) sound.current = createSound();
    const next = !sound.current.on; sound.current.set(next); setSoundOn(next);
  }, []);

  const chooseRef = useRef(choose), openRef = useRef(open), resetRef = useRef(reset);
  chooseRef.current = choose; openRef.current = open; resetRef.current = reset;

  useEffect(() => {
    let cancelled = false, bootTimer: number | undefined;
    import('./scene').then(({ createScene }) => {
      if (cancelled || !host.current) return;
      try {
        const created = createScene(host.current, {
          select: id => chooseRef.current(id),
          opened: id => openRef.current(id),
          hover: setHint,
          link: href => { window.open(href, '_blank', 'noopener,noreferrer'); },
          putBack: () => resetRef.current(),
          progress: p => setProgress(p),
          cue: name => sound.current?.play(name),
        });
        api.current = created;
        created.ready.then(() => {
          if (cancelled) return;
          setProgress(1); setReady(true);
          bootTimer = window.setTimeout(() => setBooted(true), 1500);
          const pending = state.current.active;
          if (pending) created.load(pending);
        }).catch(e => { console.error(e); if (!cancelled) setError(true); });
      } catch (e) { console.error(e); setError(true); }
    }).catch(e => { console.error(e); if (!cancelled) setError(true); });
    // a link straight to a section opens it; the desk catches up when it has loaded
    const linked = sections.find(s => slug(s.id) === window.location.hash.slice(1));
    if (linked) chooseRef.current(linked.id);
    return () => { cancelled = true; window.clearTimeout(bootTimer); window.clearTimeout(closeTimer.current); api.current?.dispose(); api.current = null; sound.current?.dispose(); sound.current = null; };
  }, []);

  // The still was rendered from the wide-screen seat. Narrower windows sit further back, so scale it to match.
  useEffect(() => {
    if (booted) return;
    function fit() {
      const aspect = window.innerWidth / window.innerHeight;
      const distance = Math.max(9.6, 1.6 + 5.25 / (Math.tan(Math.PI * 21 / 180) * aspect));
      still.current?.style.setProperty('--still-scale', String(9.6 / distance));
    }
    fit(); window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [booted]);

  // Keyboard: 1 to 7 open sections, Escape puts the card down, B works the blinds, Tab stays inside an open card.
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') { if (indexOpen) setIndexOpen(false); else close(true); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const typing = (e.target as HTMLElement)?.closest?.('input, textarea, select, [contenteditable]');
      if (!typing && /^[1-7]$/.test(e.key)) { choose(sections[Number(e.key) - 1].id); return; }
      if (!typing && (!expanded || closing) && e.key.toLowerCase() === 'b') { api.current?.blinds(); return; }      // B raises or lowers the blinds
      if (e.key === 'Tab' && expanded && card.current) {
        const els = card.current.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]');
        if (!els.length) return;
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === card.current)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [expanded, closing, indexOpen, close, choose]);

  useEffect(() => { if (expanded && !closing) card.current?.focus({ preventScroll: true }); }, [expanded, closing, active]);

  // the desk index closes when you click anywhere else
  useEffect(() => {
    if (!indexOpen) return;
    const away = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('.hangar-index-wrap')) setIndexOpen(false); };
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  }, [indexOpen]);

  const selected = sections.find(s => s.id === active);
  const index = selected ? sections.indexOf(selected) : -1;
  const previous = index >= 0 ? sections[(index + sections.length - 1) % sections.length] : null;
  const next = index >= 0 ? sections[(index + 1) % sections.length] : null;
  const percent = Math.round(progress * 100);
  const cardVars = origin ? ({ '--from-x': `${origin.x}px`, '--from-y': `${origin.y}px` } as CSSProperties) : undefined;
  // stepping to another project or engagement starts it from the top of the card
  useEffect(() => {
    const c = card.current; if (!c) return;
    for (const el of [c, ...Array.from(c.querySelectorAll<HTMLElement>('*'))]) if (el.scrollTop > 0) el.scrollTop = 0;
  }, [project, client]);
  const item = projects[project];
  const study = caseStudies[client];

  return (
    <main className={`hangar-app${ready ? ' is-ready' : ''}${expanded && !closing ? ' is-reading' : ''}`}>
      <div className="hangar-scene" ref={host} onPointerDown={() => setTouched(true)} aria-label="Interactive 3D desk in an aircraft maintenance office. Every object is also available through the desk index and the header." />

      {!booted && !error && (
        <div ref={still} className={`hangar-still${ready ? ' is-out' : ''}`} aria-hidden={ready} role="status" aria-label="Loading the interactive desk">
          <div className="hangar-osd">
            <div className="hangar-osd-screen">
              <span className="hangar-osd-top"><b>&#9654;&#9654; LOADING</b><b>BAY 04</b></span>
              <span className="hangar-osd-name">ROHITH<br />EJJAPARAPU</span>
              <span className="hangar-osd-meter">
                <i>
                  <em style={{ width: `${percent}%` }} />
                  <svg viewBox="0 0 48 40" style={{ left: `${percent}%` }} aria-hidden="true"><path d={PLANE} /></svg>
                </i>
                <b>{String(percent).padStart(3, ' ')}%</b>
              </span>
              <span className="hangar-osd-foot">WARMING UP THE DESK</span>
            </div>
          </div>
        </div>
      )}
      {error && <div className="hangar-loading">The 3D view is unavailable on this device. You can still read every section from the desk index below.</div>}

      <header className="hangar-header">
        <a className="hangar-name" href="#" onClick={e => { e.preventDefault(); reset(); }} aria-label="Rohith Ejjaparapu, back to the desk">ROHITH EJJAPARAPU</a>
        {/* phones only: the corner chips are hidden there, so the way to the text version sits beside the name */}
        <a className="hangar-textlink" href="/text">Text version</a>
        <nav aria-label="Main navigation">
          {headerNav.map(n => <button key={n.id} onClick={() => choose(n.id)} aria-pressed={active === n.id}>{n.label}</button>)}
        </nav>
      </header>

      {hint && !expanded && (
        <div className="hangar-object-hint" role="tooltip" style={hint.x > window.innerWidth * 0.6
          ? { right: `${window.innerWidth - hint.x + 14}px`, top: `min(calc(100dvh - 60px), ${hint.y + 14}px)` }     // near the right edge the label sits to the left of the pointer
          : { left: `${hint.x + 16}px`, top: `min(calc(100dvh - 60px), ${hint.y + 14}px)` }}>
          {hint.kind} <i>&middot;</i> {hint.label}
        </div>
      )}

      <footer className="hangar-chips">
        {!expanded && ready && <p className="hangar-keys" aria-hidden="true">Click an object on the desk <i>&middot;</i> 1 to 7 open sections <i>&middot;</i> Esc returns to the desk</p>}
        <div className="hangar-chip-row">
          {expanded && <button className="hangar-chip" onClick={() => close(true)}>PUT DOWN THE CARD <i>&middot;</i> ESC</button>}
          <div className="hangar-index-wrap">
            <button className="hangar-chip" aria-expanded={indexOpen} aria-controls="desk-index" onClick={() => setIndexOpen(v => !v)}><span aria-hidden="true">&#9776;</span> DESK INDEX</button>
            {indexOpen && (
              <div className="hangar-index" id="desk-index" role="navigation" aria-label="Desk objects">
                {sections.map(s => <button key={s.id} onClick={() => choose(s.id)} aria-pressed={active === s.id}><small>{s.code}</small>{s.label}</button>)}
                <a href={SPORTS_WRITING} target="_blank" rel="noopener noreferrer"><small>&#8599;</small>Sports writing</a>
              </div>
            )}
          </div>
          <button className="hangar-chip" aria-pressed={soundOn} onClick={toggleSound}>SOUND {soundOn ? 'ON' : 'OFF'}</button>
          <a className="hangar-chip" href="/text">TEXT VERSION</a>
        </div>
      </footer>
      <a className={`hangar-credit${process.env.NODE_ENV === 'development' ? ' is-dev' : ''}`} href="https://felixrieseberg.com/" target="_blank" rel="noopener noreferrer">Inspired by felixrieseberg.com</a>

      <nav className="hangar-dock" aria-label="Desk objects">
        {sections.map(s => <button key={s.id} onClick={() => choose(s.id)} aria-pressed={active === s.id}><small>{s.code}</small>{s.label}</button>)}
        {/* on a phone the corner chips are hidden, so the row carries their links too */}
        <a href={SPORTS_WRITING} target="_blank" rel="noopener noreferrer"><small>&#8599;</small>Sports writing</a>
        <button onClick={toggleSound} aria-pressed={soundOn}>Sound {soundOn ? 'on' : 'off'}</button>
      </nav>
      {/* phones only: there is no pointer to hover with, so say once how the desk works */}
      {ready && !expanded && !touched && <p className="hangar-touch-hint" aria-hidden="true">Swipe to look around &middot; tap an object</p>}

      {expanded && active && selected && (
        <div className={`hangar-backdrop${closing ? ' is-closing' : ''}`} onClick={e => { if (e.target === e.currentTarget) close(true); }}>
          <div className={`hangar-card is-${cardStyle}`} role="dialog" aria-modal="true" aria-labelledby="section-title" tabIndex={-1} ref={card} style={cardVars} key={active}>
            <span className="hangar-card-clip" aria-hidden="true" />
            {cardStyle === 'paper' ? (
              <div className="hangar-card-head">
                <div><span>TASK CARD</span><strong>RE-{selected.code}</strong></div>
                <div><span>STATION</span><strong>BAY 04</strong></div>
                <div><span>SHEET</span><strong>{selected.code} / 07</strong></div>
                <button onClick={() => close(true)} aria-label="Close section">CLOSE &times;</button>
              </div>
            ) : (
              <div className="hangar-form">
                <div className="hangar-form-top">
                  <div className="hangar-form-mark"><img src="/rohith-re-icon.svg" alt="" width={38} height={38} /><span>Rohith<br />Ejjaparapu</span></div>
                  <div className="hangar-form-title"><strong>TASK CARD</strong><i aria-hidden="true" /></div>
                  <div className="hangar-form-close"><span>Reader approval</span><button onClick={() => close(true)} aria-label="Close section">CLOSE &times;</button></div>
                </div>
                <div className="hangar-form-code">RE-T0{selected.code} / {slug(selected.id).toUpperCase()}</div>
                <div className="hangar-form-grid">
                  <div className="hf-a"><span>Task name:</span><h2 id="section-title">{selected.label}</h2></div>
                  <div className="hf-b"><span>Station:</span><b>BAY 04, SHIFT OFFICE</b></div>
                  <div className="hf-c"><span>Subject:</span><b>ROHITH EJJAPARAPU</b></div>
                  <div className="hf-d"><span>Type:</span><b>{formMeta[selected.id].type}</b></div>
                  <div className="hf-e"><span>Priority:</span><b>{formMeta[selected.id].priority}</b></div>
                  <div className="hf-f"><span>Sheet:</span><b>{selected.code} of 07</b></div>
                  <div className="hf-g"><span>Entries:</span><b>{formMeta[selected.id].entries}</b></div>
                  <div className="hf-h"><span>Required reading:</span><b>YES <u>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</u></b></div>
                </div>
              </div>
            )}
            <div className="hangar-card-body">
              {cardStyle === 'paper' ? <>
                <p className="hangar-eyebrow">FROM THE DESK</p>
                <h2 id="section-title">{selected.label}</h2>
              </> : <p className="hangar-form-label">Task description:</p>}

              {active === 'about' && <>
                <div className="hangar-about">
                  <img src="/hangar/rohith-about.webp" alt="Rohith Ejjaparapu" />
                  <div>
                    <h3>From business strategy to customer outcomes.</h3>
                    <p>I’m Rohith, a Solution Lead with a background in aerospace engineering and international management. I work across account management, consulting, and product development.</p>
                    <p>My work includes shaping strategy, building AI use cases, and building the team to deliver them to customers.</p>
                    <p>I like a good strategy presentation. I like seeing it work in practice even more.</p>
                  </div>
                </div>
                <div className="hangar-sector">Aviation &middot; Aerospace &amp; defense &middot; Automotive &middot; Discrete manufacturing &middot; Energy<p>Experience across manufacturing and aftermarket operations.</p></div>
                {focusAreas.map(f => <article key={f.id}><h3>{f.label}</h3><p>{f.description}</p></article>)}
              </>}

              {active === 'experience' && work.map(e => (
                <article key={e.company}>
                  <p className="hangar-eyebrow">{e.context}</p>
                  <h3>{e.company}</h3>
                  <h4>{e.role}</h4>
                  <p className="hangar-period">{e.period}</p>
                  <p className="hangar-summary"><em>{e.summary}</em></p>
                  <ul>{e.details.map(d => <li key={d}>{d}</li>)}</ul>
                </article>
              ))}

              {active === 'clients' && <>
                <div className="hangar-project-controls">
                  <button onClick={() => setClient((client + caseStudies.length - 1) % caseStudies.length)} aria-label="Previous engagement">&larr;</button>
                  <span>{String(client + 1).padStart(2, '0')} / {String(caseStudies.length).padStart(2, '0')}</span>
                  <button onClick={() => setClient((client + 1) % caseStudies.length)} aria-label="Next engagement">&rarr;</button>
                </div>
                <article className="hangar-project" key={client}>
                  <p className="hangar-eyebrow">{study.category}</p>
                  <h3>{study.title}</h3>
                  <figure className="hangar-drawing">
                    <ProjectDrawing type={study.visual} />
                    <figcaption><span>FIG. {study.number}</span><span>{study.client}</span></figcaption>
                  </figure>
                  <p>{study.intro}</p>
                  <h4>The problem</h4><p>{study.problem}</p>
                  <h4>My role</h4><p>{study.work}</p>
                  {study.result && <><h4>Outcome</h4><p>{study.result}</p></>}
                  <ul className="hangar-tags">{study.tags.map(t => <li key={t}>{t}</li>)}</ul>
                </article>
                <div className="hangar-project-index">
                  {caseStudies.map((c, i) => <button key={c.number} onClick={() => setClient(i)} aria-pressed={client === i}>{c.client}</button>)}
                </div>
              </>}

              {active === 'projects' && <>
                <div className="hangar-project-controls">
                  <button onClick={() => setProject((project + projects.length - 1) % projects.length)} aria-label="Previous project">&larr;</button>
                  <span>{String(project + 1).padStart(2, '0')} / {String(projects.length).padStart(2, '0')}</span>
                  <button onClick={() => setProject((project + 1) % projects.length)} aria-label="Next project">&rarr;</button>
                </div>
                <article className="hangar-project" key={project}>
                  <p className="hangar-eyebrow">PERSONAL PROJECT / {String(project + 1).padStart(2, '0')}</p>
                  <h3>{item.title}</h3>
                  {item.image && <img className={`hangar-figure${item.tall ? ' is-tall' : ''}`} src={item.image} alt={item.imageAlt ?? ''} loading="lazy" />}
                  <p>{item.description}</p>
                  {item.detail && <p className="hangar-detail">{item.detail}</p>}
                  <a className="hangar-primary" href={item.href} target="_blank" rel="noopener noreferrer">{item.action ?? 'Watch walkthrough'} &#8599;</a>
                </article>
                <div className="hangar-project-index">
                  {projects.map((p, i) => <button key={p.title} onClick={() => setProject(i)} aria-pressed={project === i}>{p.title}</button>)}
                </div>
              </>}

              {active === 'fitness' && <>
                <img className="hangar-photo" src="/rohith-fitness.webp" alt="Rohith during his fitness transformation" />
                <h3>89 kg to 60 kg. One consistent day at a time.</h3>
                <p>Training is a big part of my life. I’ve been through a transformation from 89 kg to 60 kg, and I’m preparing to compete in an ICN natural bodybuilding competition in 2027.</p>
                <p>The work happens in the ordinary days: training, tracking food, walking, and showing up again. Progress rarely comes with a dramatic soundtrack.</p>
                <a className="hangar-primary" href="https://www.youtube.com/watch?v=PR9-Q1K3dGI" target="_blank" rel="noopener noreferrer">Watch my fitness journey &#8599;</a>
              </>}

              {active === 'hobbies' && <>
                <img className="hangar-photo is-tall" src="/lego-iron-man.webp" alt="Rohith’s LEGO Iron Man build" />
                <h3>Some assembly required.</h3>
                <p>I enjoy building LEGO. There’s something satisfying about putting the pieces together and watching a model take shape, one step at a time.</p>
                <h3>A different kind of analysis.</h3>
                <p>I follow sport and write about the moments and stories that don’t always make the headlines. Curiosity still does most of the work; the opinions are slightly less diplomatic.</p>
                <a className="hangar-primary" href={SPORTS_WRITING} target="_blank" rel="noopener noreferrer">Read my sports writing &#8599;</a>
              </>}

              {active === 'contact' && <>
                <h3>Let’s start a conversation.</h3>
                <p>Interested in working together, or curious about something on the desk? Get in touch. If you’d like my résumé, just ask.</p>
                <div className="hangar-contact">
                  <a href="https://wa.me/919500941889" target="_blank" rel="noopener noreferrer"><span>WhatsApp</span><b>&#8599;</b></a>
                  <a href="mailto:rohithejjaparapu@gmail.com"><span>Email</span><b>&#8599;</b></a>
                  <a href="https://www.linkedin.com/in/rohithejjaparapu/" target="_blank" rel="noopener noreferrer"><span>LinkedIn</span><b>&#8599;</b></a>
                </div>
              </>}

              {previous && next && (
                <div className="hangar-card-foot">
                  <button onClick={() => choose(previous.id)}><span>&larr; {previous.code}</span>{previous.label}</button>
                  <button onClick={() => choose(next.id)}><span>{next.code} &rarr;</span>{next.label}</button>
                </div>
              )}
              {cardStyle === 'form' && <p className="hangar-form-foot"><span>Date printed: {printed()}</span><span>Form RE-001 Rev 02</span><span>Page {Number(selected.code)} of 7</span></p>}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
