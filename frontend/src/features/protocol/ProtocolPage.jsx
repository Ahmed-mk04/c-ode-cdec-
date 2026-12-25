import { Fragment, useState } from 'react';
import { Activity, ArrowRight, BookOpen, Clock3, Crosshair, FileText, Fingerprint, Gavel, LockKeyhole, Pencil, Scale, ShieldCheck, Swords, Users } from 'lucide-react';
import logo from '../../assets/logos/c-ode-full-logo.svg';
import ProtocolVisual from './ProtocolVisual';
import { getPublishedDocument } from './rulesData';
import './ProtocolPage.css';
import { LIVE, wording } from '../../live/mode.js';

const ICONS = { team: Users, format: Swords, scoring: Activity, time: Clock3, submission: FileText, tie: Scale, fair: ShieldCheck };

/** Displays published content; optional controls are supplied by an authorized host. */
export default function ProtocolPage({ document, settings, preview = false, onEdit, hasChanges = false, onPublish, publishError = '' }) {
  const allowPreview = import.meta.env.DEV && preview;
  const published = getPublishedDocument(document, settings);
  const [selected, setSelected] = useState(null);
  const section = published?.sections.find((item) => item.id === selected) || published?.sections[0];
  const total = String(published?.sections.length || 0).padStart(2, '0');
  const pending = allowPreview && section
    ? (document.sections.find((item) => item.id === section.id)?.configuration || []).filter((item) => item.status === 'pending')
    : [];
  const openSection = (id) => {
    setSelected(id);
    if (window.matchMedia('(max-width: 740px)').matches) {
      window.requestAnimationFrame(() => window.document.getElementById('protocol-article')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      }));
    }
  };

  return <main className="pr-page">
    <div className="pr-background" aria-hidden="true"><div className="pr-background__scan" /><svg viewBox="0 0 1400 700" preserveAspectRatio="none"><path d="M0 440 L280 130 L590 330 L900 95 L1400 300 M280 130 L235 530 L590 330 L1010 620 L1400 300" /><circle cx="280" cy="130" r="4" /><circle cx="590" cy="330" r="4" /><circle cx="900" cy="95" r="4" /></svg></div>
    <div className="pr-wrap">
      <header className="pr-hero">
        <div className="pr-top"><img src={logo} alt="C-ODE" /><span><span className="pr-top__dot" /> {allowPreview ? 'DEVELOPMENT PREVIEW' : 'OFFICIAL RULEBOOK'}</span></div>
        <div className="pr-hero__body"><div className="pr-hero__copy"><p><Fingerprint size={16} /> OPERATION DOSSIER <i>/</i> {published?.id || 'CLASSIFIED'}</p><h1>THE C-ODE <span>PROTOCOL</span><b>.</b></h1><div className="pr-hero__subtitle"><span>OFFICIAL COMPETITION RULES</span><i /> <small>READ. UNDERSTAND. COMPETE.</small></div></div><div className="pr-stamp" aria-hidden="true">CLASSIFIED<small>AUTHORIZED ACCESS ONLY</small></div></div>
        <div className="pr-hero__bottom"><span>COMPETITION OPERATIONS <b>{'//'}</b> RULEBOOK</span><span>DOCUMENT {(LIVE ? published?.version?.replace('PREVIEW ', '') : published?.version) || 'UNAVAILABLE'} <b>•</b> {published?.publishedAt ? new Date(published.publishedAt).toLocaleDateString() : allowPreview ? 'FICTIONAL PREVIEW' : 'PUBLICATION DATE UNAVAILABLE'}</span></div>
        <div className="pr-tape" aria-hidden="true"><span>CAUTION &nbsp; / / &nbsp; CLASSIFIED PROTOCOL &nbsp; / / &nbsp; AUTHORIZED PERSONNEL ONLY &nbsp; / / &nbsp; C-ODE</span></div>
      </header>

      {!published || !section ? <section className="pr-unavailable"><LockKeyhole size={25} /><h2>RULEBOOK UNAVAILABLE</h2><p>No published regulations are available.</p></section> : <>
        <div className="pr-directory-head"><div><span>01 — {total}</span><h2>PROTOCOL <b>DIRECTORY</b></h2></div><p>SELECT A CLASSIFIED FILE TO REVIEW ITS REGULATIONS</p><span className="pr-directory-head__right"><span /> {onEdit ? wording('ADMIN // MOCK', 'ADMIN // EDIT ACCESS') : 'READ-ONLY ACCESS'}</span></div>
        {onEdit && hasChanges && <div className="pr-admin-publish"><span role="status">{wording('UNPUBLISHED CHANGES · LOCAL MOCK', 'UNPUBLISHED CHANGES')}</span><button type="button" onClick={onPublish}>Publish Changes</button></div>}
        {onEdit && publishError && <p className="pr-admin-error" role="alert">{publishError}</p>}
        <div className="pr-layout">
          <nav className="pr-directory" aria-label="Protocol file directory">
            {published.sections.map((item) => {
              const Icon = ICONS[item.icon] || BookOpen;
              const directoryButton = <button type="button" className={`pr-file${section.id === item.id ? ' is-active' : ''}`} aria-current={section.id === item.id ? 'true' : undefined} aria-controls="protocol-article" onClick={() => openSection(item.id)}>
                <span className="pr-file__number">{item.number}</span><span className="pr-file__icon"><Icon size={18} /></span><span className="pr-file__copy"><small>{item.file}</small><strong>{item.title}</strong></span><ArrowRight className="pr-file__arrow" size={15} />
              </button>;
              return onEdit ? <div className="pr-admin-file" key={item.id}>{directoryButton}<button className="pr-admin-edit" type="button" onClick={() => onEdit(item)} aria-label={`Edit ${item.title}`}><Pencil size={12} /> Edit</button></div> : <Fragment key={item.id}>{directoryButton}</Fragment>;
            })}
          </nav>

          <article className="pr-article" id="protocol-article" aria-labelledby="protocol-title" aria-live="polite" key={section.id}>
            <div className="pr-article__top"><span><span /> AUTHORIZED FILE // {section.file}</span><span>{section.number} / {total}</span></div>
            <div className="pr-article__heading"><div><p><Crosshair size={14} /> PROTOCOL {section.number} <i>/</i> REGULATION FILE</p><h2 id="protocol-title">{section.title}</h2><span>{section.description}</span></div><strong aria-hidden="true">{section.number}</strong></div>
            <div className="pr-article__content">
              {section.visual && <ProtocolVisual type={section.visual} content={section.visualContent || {}} preview={allowPreview} />}
              <section className="pr-regulations" aria-label="Published regulations"><div className="pr-section-label"><span><Gavel size={15} /> REGULATIONS</span><small>OFFICIAL RECORD</small></div>
                {section.regulations.length ? <ol>{section.regulations.map((rule, index) => <li key={rule.id}><b>{section.number}.{String(index + 1).padStart(2, '0')}</b><span>{rule.text}</span></li>)}</ol> : <p className="pr-regulations__empty">No regulations have been published for this section.</p>}
              </section>
              {section.critical && <div className="pr-critical"><ShieldCheck size={18} /><div><small>CRITICAL DIRECTIVE</small><strong>{section.critical}</strong></div></div>}
              {section.configuration.length > 0 && <section className="pr-config"><div className="pr-section-label"><span><Activity size={15} /> PUBLISHED CONFIGURATION</span></div>{section.configuration.map((item) => <div key={item.id}><span>{item.label}</span><strong>{item.value ?? '—'}</strong></div>)}</section>}
              {pending.length > 0 && <section className="pr-config pr-config--pending"><div className="pr-section-label"><span><LockKeyhole size={15} /> PENDING CONFIGURATION</span><small>PREVIEW ONLY // NOT A RULE</small></div>{pending.map((item) => <div key={item.id}><span>{item.label}</span><strong>PENDING</strong></div>)}</section>}
            </div>
            <div className="pr-article__foot"><span><LockKeyhole size={13} /> CLASSIFIED // READ-ONLY DOCUMENT</span><span>END OF FILE {section.number}</span></div>
          </article>
        </div>
        <footer className="pr-footer"><span>C-ODE // COMPETITION OPERATIONS</span><span>{allowPreview ? 'PREVIEW DATA // NOT AN OFFICIAL PUBLICATION' : 'PUBLISHED RULES // READ ONLY'}</span></footer>
      </>}
    </div>
  </main>;
}
