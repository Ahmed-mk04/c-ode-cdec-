/**
 * Reusable official-statistic tile. `value` may be a string or node so callers
 * can format rank, points and zero-padded counts without changing the layout.
 */
export default function StatTile({ icon: Icon, label, value, unit, note, tone = 'default' }) {
  return (
    <div className={`mt-stat mt-stat--${tone}`}>
      <div className="mt-stat__top">
        <span className="mt-stat__icon" aria-hidden="true">
          <Icon size={16} />
        </span>
        <span className="mt-stat__label">{label}</span>
      </div>
      <p className="mt-stat__value">
        <strong>{value}</strong>
        {unit ? <span>{unit}</span> : null}
      </p>
      {note ? <p className="mt-stat__note">{note}</p> : null}
    </div>
  );
}
