import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronLeft, ChevronRight, Menu, ShieldCheck, X } from 'lucide-react';
import logo from '../../assets/logos/c-ode-full-logo.svg';
import { ADMIN_NAVIGATION } from './adminNavigation';
import { StatusBadge } from './AdminUI';

export default function AdminShell({ operator, connection, competition, currentView, onNavigate, collapsed, onToggle, mobileOpen, onMobileClose, onMobileOpen, onNotifications, children }) {
  const current = ADMIN_NAVIGATION.flatMap((group) => group.items).find((item) => item.id === currentView);
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 740px)').matches);
  const closeRef = useRef(null);
  const menuRef = useRef(null);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 740px)');
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (!narrow || !mobileOpen) return undefined;
    closeRef.current?.focus();
    const onKeyDown = (event) => { if (event.key === 'Escape') onMobileClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); menuRef.current?.focus(); };
  }, [mobileOpen, narrow, onMobileClose]);
  return <div className={`adm-shell${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}>
    {mobileOpen && <button className="adm-mobile-scrim" type="button" aria-label="Close navigation" onClick={onMobileClose} />}
    <aside className="adm-sidebar" aria-label="Admin navigation" inert={narrow && !mobileOpen ? true : undefined}>
      <div className="adm-sidebar__brand"><img src={logo} alt="C-ODE" /><span>ADMIN<br /><b>CONTROL CENTER</b></span><button ref={closeRef} type="button" className="adm-sidebar__close" aria-label="Close navigation" onClick={onMobileClose}><X size={17} /></button></div>
      <div className="adm-sidebar__label">OPERATION CONTROL <span>01</span></div>
      <nav className="adm-nav" aria-label="Administration modules">
        {ADMIN_NAVIGATION.map((group) => <div className="adm-nav__group" key={group.label}><p>{group.label}</p>{group.items.map(({ id, label, icon: Icon }) => <button key={id} type="button" title={label} aria-label={label} aria-current={currentView === id ? 'page' : undefined} className={`adm-nav__item${currentView === id ? ' is-active' : ''}`} onClick={() => { onNavigate(id); onMobileClose(); }}><Icon size={16} aria-hidden="true" /><span>{label}</span>{currentView === id && <i />}</button>)}</div>)}
      </nav>
      <div className="adm-sidebar__foot"><div><ShieldCheck size={16} /><span>ADMIN WORKSPACE<small>DEVELOPMENT PREVIEW</small></span></div><button type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={onToggle}>{collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button></div>
    </aside>

    <div className="adm-workspace">
      <header className="adm-header">
        <button ref={menuRef} className="adm-mobile-menu" type="button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={onMobileOpen}><Menu size={19} /></button>
        <div className="adm-breadcrumb" aria-label="Breadcrumb"><span>CONTROL CENTER</span><ChevronRight size={13} /><strong>{current?.label || 'Dashboard'}</strong></div>
        <div className="adm-header__right">
          <span className="adm-header__competition"><small>COMPETITION</small><StatusBadge tone={competition.tone}>{competition.label}</StatusBadge></span>
          <span className="adm-header__connection"><i /> {connection} <small>· MOCK</small></span>
          <button type="button" className="adm-header__bell" aria-label="Notifications (demo)" onClick={onNotifications}><Bell size={18} /><i /></button>
          <div className="adm-user"><span>{operator.initials}</span><div><strong>{operator.name}</strong><small>{operator.role}</small></div></div>
        </div>
      </header>
      <main className="adm-content" id="admin-main">{children}</main>
    </div>
  </div>;
}
