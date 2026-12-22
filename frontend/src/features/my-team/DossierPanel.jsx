import { useId } from 'react';

/**
 * Shared outer card for every My Team section: standard C-ODE glass surface,
 * compact header with kicker, and a right-aligned status/meta slot.
 */
export default function DossierPanel({ icon: Icon, kicker, title, aside, className = '', children }) {
  const headingId = useId();

  return (
    <section className={`mt-panel ${className}`} aria-labelledby={headingId}>
      <header className="mt-panel__head">
        <div className="mt-panel__title">
          <span className="mt-panel__icon" aria-hidden="true">
            <Icon size={17} />
          </span>
          <div>
            <p className="mt-panel__kicker">{kicker}</p>
            <h2 id={headingId}>{title}</h2>
          </div>
        </div>
        {aside ? <div className="mt-panel__aside">{aside}</div> : null}
      </header>
      {children}
    </section>
  );
}
