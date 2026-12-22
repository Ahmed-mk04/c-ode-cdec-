/**
 * Compact classification/module status badge.
 * Tones: neutral | live | info | success | warning | danger | champion.
 */
export default function StatusPill({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span className={`mt-pill mt-pill--${tone} ${className}`.trim()}>
      {Icon ? <Icon size={12} aria-hidden="true" /> : <i className="mt-pill__dot" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
