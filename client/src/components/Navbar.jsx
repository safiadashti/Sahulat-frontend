import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout, unread } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  const link = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-ink'}`;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-lg font-extrabold text-white">S</span>
          <span className="text-xl font-extrabold tracking-tight">Sahulat<span className="text-brand-600">.</span></span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={link}>Home</NavLink>
          <NavLink to="/services" className={link}>Services</NavLink>
          <NavLink to="/track" className={link}>Track</NavLink>
          {user && <NavLink to="/dashboard" className={link}>Dashboard</NavLink>}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link to="/notifications" className="relative rounded-xl border border-slate-200 p-2.5 hover:bg-slate-100" aria-label="Notifications">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>
                {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unread}</span>}
              </Link>
              <div className="text-right leading-tight">
                <div className="text-sm font-semibold">{user.name}</div>
                <div className="text-[11px] capitalize text-slate-500">{user.role}</div>
              </div>
              <button className="btn-ghost" onClick={() => { logout(); nav('/'); }}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Login</Link>
              <Link to="/register" className="btn-primary">Get started</Link>
            </>
          )}
        </div>

        <button className="rounded-lg border border-slate-200 p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
        </button>
      </div>

      {open && (
        <div className="space-y-1 border-t border-slate-100 bg-white px-4 py-3 md:hidden" onClick={() => setOpen(false)}>
          <Link className="block rounded-lg px-3 py-2" to="/">Home</Link>
          <Link className="block rounded-lg px-3 py-2" to="/services">Services</Link>
          <Link className="block rounded-lg px-3 py-2" to="/track">Track booking</Link>
          {user ? (
            <>
              <Link className="block rounded-lg px-3 py-2" to="/dashboard">Dashboard</Link>
              <Link className="block rounded-lg px-3 py-2" to="/notifications">Notifications {unread > 0 && `(${unread})`}</Link>
              <button className="block w-full rounded-lg px-3 py-2 text-left text-rose-600" onClick={() => { logout(); nav('/'); }}>Logout</button>
            </>
          ) : (
            <>
              <Link className="block rounded-lg px-3 py-2" to="/login">Login</Link>
              <Link className="block rounded-lg px-3 py-2 font-semibold text-brand-700" to="/register">Get started</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}
