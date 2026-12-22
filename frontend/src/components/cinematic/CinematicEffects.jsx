import './CinematicEffects.css';

/** Decorative effects driven by the parent cinematic's --fx-duration. */
export default function CinematicEffects({ mode = 'intro', direction = 'a' }) {
  return (
    <div className={`cfx cfx--${mode} cfx--${direction}`} aria-hidden="true">
      <div className="cfx__red" />
      <div className="cfx__speed" />
      <div className="cfx__burst">
        <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid meet">
          <g fill="#a81429" fillOpacity=".8">
            <path d="M393 294 337 244 354 277 265 254 327 295 254 319 346 318 301 367 370 341 398 402 415 343 488 380 452 330 546 335 473 304 548 265 460 280 475 230 423 275 400 201Z" />
            <path d="M255 187 215 158 230 194 184 204 237 213 261 243 262 211 305 204Z" />
            <path d="M561 366 600 342 587 375 639 392 586 397 566 430 557 397 519 389Z" />
            <circle cx="163" cy="304" r="9" /><circle cx="613" cy="218" r="13" /><circle cx="302" cy="151" r="7" />
            <circle cx="513" cy="459" r="8" /><circle cx="659" cy="337" r="6" /><circle cx="182" cy="401" r="5" />
            <ellipse cx="284" cy="431" rx="5" ry="15" transform="rotate(36 284 431)" />
            <ellipse cx="554" cy="151" rx="5" ry="16" transform="rotate(49 554 151)" />
          </g>
        </svg>
      </div>
      <div className="cfx__impact" />
      {mode === 'victory' && <div className="cfx__title" data-text="FINAL STRIKE">FINAL STRIKE</div>}
      <div className="cfx__particles">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ '--angle': `${i * 20}deg`, '--travel': `${90 + (i * 37) % 180}px`, '--delay': `${(i % 3) * 0.012}s` }} />
        ))}
      </div>
    </div>
  );
}
