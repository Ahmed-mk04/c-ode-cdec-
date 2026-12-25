import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, LoaderCircle, Search, X } from 'lucide-react';
import { wording } from '../../live/mode.js';

export function StatusBadge({ children, tone = 'neutral' }) {
  return <span className={`adm-badge adm-badge--${tone}`}><i aria-hidden="true" />{children}</span>;
}

export function StatCard({ label, value, detail, icon: Icon, tone }) {
  return <div className={`adm-stat${tone ? ` adm-stat--${tone}` : ''}`}><div className="adm-stat__top"><span>{label}</span><Icon size={17} aria-hidden="true" /></div><strong>{value}</strong><small>{detail}</small></div>;
}

export function FormField({ label, id, children, help }) {
  const generated = useId();
  const fieldId = id || generated;
  return <label className="adm-field" htmlFor={fieldId}><span>{label}</span>{typeof children === 'function' ? children(fieldId) : children}{help && <small>{help}</small>}</label>;
}

export function SelectField({ label, value, onChange, options, className = '' }) {
  return <FormField label={label}>{(id) => <select id={id} className={`adm-select ${className}`} value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select>}</FormField>;
}

export function SearchField({ label, value, onChange, placeholder = 'Search' }) {
  return <label className="adm-search"><Search size={15} aria-hidden="true" /><span className="adm-sr">{label}</span><input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} /></label>;
}

export function FilterSelect({ label, value, onChange, options }) {
  return <label className="adm-filter"><span className="adm-sr">{label}</span><select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

export function DataTable({ columns, rows, rowKey = 'id', emptyTitle = 'No matching records', emptyMessage = 'No records found.' }) {
  return rows.length ? <div className="adm-table-wrap"><table className="adm-table"><thead><tr>{columns.map((column) => <th scope="col" key={column.key} aria-sort={column.sortDirection}>{column.label}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row[rowKey]}>{columns.map((column) => <td key={column.key}>{column.render ? column.render(row) : row[column.key]}</td>)}</tr>)}</tbody></table></div> : <EmptyState title={emptyTitle} description={emptyMessage} />;
}

export function Pagination({ page, pageCount, onChange, from, to, total }) {
  return <div className="adm-pagination"><span>{total ? `Showing ${from}–${to} of ${total}` : 'No records'}</span><div><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={15} /></button><span>Page {page} / {pageCount}</span><button type="button" aria-label="Next page" disabled={page >= pageCount} onClick={() => onChange(page + 1)}><ChevronRight size={15} /></button></div></div>;
}

export function EmptyState({ title, description }) {
  return <div className="adm-empty"><strong>{title}</strong>{description && <p>{description}</p>}</div>;
}

export function LoadingState({ label = 'Loading records' }) {
  return <div className="adm-empty" role="status"><LoaderCircle className="adm-loading" size={19} /><strong>{label}</strong></div>;
}

export function ErrorState({ title = 'Unable to load', description, onRetry }) {
  return <div className="adm-empty" role="alert"><AlertCircle size={19} /><strong>{title}</strong>{description && <p>{description}</p>}{onRetry && <button className="adm-button" type="button" onClick={onRetry}>Try again</button>}</div>;
}

export function Modal({ title, children, onClose, variant = 'modal' }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const previous = document.activeElement;
    const panel = ref.current;
    panel?.querySelector('button')?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key === 'Tab') {
        const focusable = [...panel.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')];
        if (!focusable.length) { event.preventDefault(); return; }
        const first = focusable[0]; const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previous?.focus?.(); };
  }, [onClose]);
  // Portal outside fixed Admin containers so backdrop and panel stack above the bottom navbar.
  return createPortal(<div className={`adm-modal-backdrop${variant === 'drawer' ? ' adm-modal-backdrop--drawer' : ''}`} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className={`adm-modal${variant === 'drawer' ? ' adm-modal--drawer' : ''}`} ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId}><header><h2 id={titleId}>{title}</h2><button type="button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></header>{children}</section></div>, document.body);
}

export function ConfirmDialog({ title, description, confirmLabel, onClose, onConfirm, note = wording('This preview does not send commands or change competition state.', 'This action applies immediately to the competition.') }) {
  return <Modal title={title} onClose={onClose}><div className="adm-modal__body"><span className="adm-modal__warning"><AlertCircle size={19} /> {wording('MOCK ACTION // NO LIVE EFFECT', 'LIVE ACTION // IMMEDIATE EFFECT')}</span><p>{description}</p><p className="adm-modal__note">{note}</p></div><footer><button className="adm-button" type="button" onClick={onClose}>Cancel</button><button className="adm-button adm-button--primary" type="button" onClick={onConfirm}>{confirmLabel}</button></footer></Modal>;
}

export function Toast({ message, onDismiss, tone = 'success' }) {
  const Icon = tone === 'error' ? AlertCircle : CheckCircle2;
  return message ? createPortal(<div className={`adm-toast${tone === 'error' ? ' adm-toast--error' : ''}`} role={tone === 'error' ? 'alert' : 'status'}><Icon size={17} /><span>{message}</span><button type="button" aria-label="Dismiss notification" onClick={onDismiss}><X size={15} /></button></div>, document.body) : null;
}
