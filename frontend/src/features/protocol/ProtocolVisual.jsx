import { Fragment } from 'react';
import { ArrowRight, CheckCircle2, Clock3, Code2, Eye, FileKey2, FlaskConical, Gavel, LockKeyhole, Monitor, ShieldCheck, Swords, Trophy, UserRound } from 'lucide-react';

function TeamVisual({ content }) {
  return <div className="pr-visual pr-team-visual">
    <div className="pr-visual__caption">{content.caption} <span>{content.meta}</span></div>
    <div className="pr-team-visual__operatives">
      {(content.operatives || []).map((operative, index) => <Fragment key={`${operative}-${index}`}>{index > 0 && <span className="pr-team-visual__plus">+</span>}<div><UserRound size={22} /><span>{operative}</span></div></Fragment>)}
    </div>
    <div className="pr-team-visual__line" />
    <div className="pr-team-visual__assets"><span><FileKey2 size={17} /><b>{content.accountCount}</b> {content.account}</span><span><Monitor size={17} /><b>{content.workstationCount}</b> {content.workstation}</span></div>
    <div className="pr-team-visual__foot"><ShieldCheck size={14} /> {content.footer}</div>
  </div>;
}

function FormatVisual({ content }) {
  return <div className="pr-visual pr-format">
    <div className="pr-visual__caption">{content.caption} <span>{content.meta}</span></div>
    <div className="pr-format__phases">{(content.phases || []).map((phase, index) => <div key={phase.number}><small>PHASE {phase.number}</small><strong>{phase.title}</strong><span>{phase.detail}</span>{index === 0 && <ArrowRight className="pr-format__phase-arrow" size={21} aria-hidden="true" />}</div>)}</div>
    <div className="pr-bracket" aria-label={content.bracketLabel}>
      <div className="pr-bracket__lines"><i /><i /><i /><i /></div><div className="pr-bracket__final"><Trophy size={15} /> {content.final}</div><div className="pr-bracket__third">{content.placement}</div>
    </div>
    <small className="pr-format__note">{content.note}</small>
  </div>;
}

function ScoringVisual({ preview, content }) {
  return <div className="pr-visual pr-scoring">
    <div className="pr-visual__caption">{content.caption} <span>{content.meta}</span></div>
    <div className="pr-scoring__graph"><div className="pr-scoring__axis"><span>{content.vertical}</span><span>{content.horizontal}</span></div><div className="pr-scoring__placeholder"><LockKeyhole size={22} /><strong>{content.placeholder}</strong>{preview && <small>AWAITING PUBLICATION</small>}</div></div>
    <div className="pr-scoring__legend">{(content.legend || []).map((label) => <span key={label}><i /> {label}</span>)}</div>
  </div>;
}

function SubmissionVisual({ content }) {
  const stepIcons = [Code2, FlaskConical, ArrowRight, CheckCircle2];
  const testIcons = [Eye, Code2, LockKeyhole];
  return <div className="pr-visual pr-submission">
    <div className="pr-visual__caption">{content.caption} <span>{content.meta}</span></div>
    <div className="pr-submission__steps">{(content.steps || []).map((label, i) => { const Icon = stepIcons[i] || Code2; return <div key={`${label}-${i}`}><span><Icon size={18} /></span><strong>{label}</strong><small>{String(i + 1).padStart(2, '0')}</small></div>; })}</div>
    <div className="pr-submission__tests">{(content.tests || []).map((test, i) => { const Icon = testIcons[i] || Eye; return <span key={`${test.title}-${i}`}><Icon size={15} /><b>{test.title}</b> {test.detail}</span>; })}</div>
  </div>;
}

function SealedVisual({ type, preview, content }) {
  const Icon = { time: Clock3, tie: Gavel, fair: ShieldCheck }[type];
  return <div className={`pr-visual pr-sealed pr-sealed--${type}`}>
    <div className="pr-visual__caption">{content.caption} <span>CLASSIFIED FILE</span></div>
    <div className="pr-sealed__body"><span className="pr-sealed__icon"><Icon size={35} strokeWidth={1.3} /></span><div><small>DIRECTIVE // {content.meta}</small><strong>{preview ? 'AWAITING CONFIGURATION' : 'OFFICIAL PUBLICATION'}</strong><p>{preview ? 'Details will be displayed when officially confirmed.' : 'Consult published regulations for available details.'}</p></div></div>
    <div className="pr-sealed__bars"><i /><i /><i /><i /></div>
  </div>;
}

export default function ProtocolVisual({ type, preview, content = {} }) {
  if (type === 'team') return <TeamVisual content={content} />;
  if (type === 'format') return <FormatVisual content={content} />;
  if (type === 'scoring') return <ScoringVisual preview={preview} content={content} />;
  if (type === 'submission') return <SubmissionVisual content={content} />;
  if (['time', 'tie', 'fair'].includes(type)) return <SealedVisual type={type} preview={preview} content={content} />;
  return <div className="pr-visual pr-sealed"><Swords size={24} aria-hidden="true" /></div>;
}
