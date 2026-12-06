import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, fileUrl } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { AREAS, CATEGORIES } from './Register.jsx';

const TABS = ['Overview', 'Bookings', 'Providers', 'Services', 'Users', 'Support'];

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="card p-5">
      <div className="mb-3 font-extrabold">{title}</div>
      {rows.length === 0 && <div className="text-sm text-slate-400">No data yet</div>}
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex justify-between text-xs"><span>{r.label}</span><span className="font-semibold">{r.count}</span></div>
            <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-600" style={{ width: `${(r.count / max) * 100}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { tick, toast } = useAuth();
  const [tab, setTab] = useState('Overview');
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Admin dashboard</h1>
      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t ? 'bg-brand-600 text-white' : 'border bg-white'}`}>{t}</button>
        ))}
      </div>
      <div className="mt-6">
        {tab === 'Overview' && <Overview tick={tick} toast={toast} />}
        {tab === 'Bookings' && <BookingsTab tick={tick} />}
        {tab === 'Providers' && <ProvidersTab tick={tick} toast={toast} />}
        {tab === 'Services' && <ServicesTab toast={toast} />}
        {tab === 'Users' && <UsersTab />}
        {tab === 'Support' && <SupportTab tick={tick} toast={toast} />}
      </div>
    </div>
  );
}

function Overview({ tick, toast }) {
  const [s, setS] = useState(null);
  useEffect(() => { api.get('/admin/stats').then((r) => setS(r.data)).catch((e) => toast(errMsg(e), 'error')); }, [tick]); // eslint-disable-line
  const csv = async () => {
    try {
      const r = await api.get('/admin/report.csv', { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a'); a.href = url; a.download = 'sahulat-bookings.csv'; a.click(); URL.revokeObjectURL(url);
    } catch (e) { toast(errMsg(e), 'error'); }
  };
  if (!s) return <div className="py-20 text-center text-slate-500">Loading...</div>;
  const cards = [
    ['Total bookings', s.totalBookings], ['Revenue (simulated)', `PKR ${s.revenue.toLocaleString()}`], ['Customers', s.customers], ['Providers', s.providers], ['Pending approvals', s.pendingProviders],
  ];
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([k, v]) => <div key={k} className="card p-5"><div className="text-xs uppercase text-slate-500">{k}</div><div className="mt-1 text-2xl font-extrabold">{v}</div></div>)}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Bars title="Bookings by status" rows={s.byStatus} />
        <Bars title="Bookings by category" rows={s.byCategory} />
        <Bars title="Bookings by area" rows={s.byArea} />
      </div>
      <button className="btn-dark mt-6" onClick={csv}>Export bookings CSV</button>
    </div>
  );
}

function BookingsTab({ tick }) {
  const [rows, setRows] = useState([]);
  const [f, setF] = useState({ q: '', status: '', category: '', area: '' });
  useEffect(() => {
    const params = Object.fromEntries(Object.entries(f).filter(([, v]) => v));
    api.get('/bookings', { params }).then((r) => setRows(r.data.bookings)).catch(() => {});
  }, [f, tick]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div>
      <div className="grid gap-3 md:grid-cols-4">
        <input className="input" placeholder="Search tracking no. / service / address" value={f.q} onChange={set('q')} />
        <select className="input" value={f.status} onChange={set('status')}><option value="">All statuses</option>{['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={f.category} onChange={set('category')}><option value="">All categories</option>{CATEGORIES.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input" value={f.area} onChange={set('area')}><option value="">All areas</option>{AREAS.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Tracking', 'Service', 'Customer', 'Provider', 'Area', 'Status', 'Amount', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b._id} className="border-t">
                <td className="px-4 py-3 font-mono text-xs">{b.trackingNumber}</td>
                <td className="px-4 py-3">{b.serviceTitle}</td>
                <td className="px-4 py-3">{b.customer?.name}</td>
                <td className="px-4 py-3">{b.provider?.name || '-'}</td>
                <td className="px-4 py-3">{b.area}</td>
                <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                <td className="px-4 py-3">PKR {b.amount.toLocaleString()} {b.paid ? '✓' : ''}</td>
                <td className="px-4 py-3"><Link className="font-semibold text-brand-700" to={`/booking/${b._id}`}>Open</Link></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="8" className="px-4 py-10 text-center text-slate-400">No bookings match.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProvidersTab({ tick, toast }) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('pending');
  const load = useCallback(() => {
    api.get('/providers', { params: status ? { status } : {} }).then((r) => setRows(r.data.providers)).catch(() => {});
  }, [status]);
  useEffect(() => { load(); }, [load, tick]);
  const decide = async (id, decision) => {
    let reason;
    if (decision === 'rejected') { reason = window.prompt('Reason for rejection?') || 'Documents not acceptable'; }
    try { await api.patch(`/providers/${id}/verify`, { decision, reason }); toast(`Provider ${decision}`, 'success'); load(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  return (
    <div>
      <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All</option><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option><option value="none">Not applied</option>
      </select>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {rows.length === 0 && <div className="card p-10 text-center text-slate-500 md:col-span-2">No providers in this list.</div>}
        {rows.map((p) => (
          <div key={p._id} className="card p-5">
            <div className="flex items-start justify-between"><div><div className="font-bold">{p.name}</div><div className="text-xs text-slate-500">{p.email} - {p.category || 'No category'} - {p.area}</div></div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize">{p.verificationStatus}</span></div>
            {p.bio && <div className="mt-2 text-sm text-slate-600">{p.bio}</div>}
            <div className="mt-3 text-sm">
              <div className="label">Documents</div>
              {p.documents?.length ? p.documents.map((d, i) => (
                <div key={i}>{d.url && d.url !== '#' ? <a className="font-semibold text-brand-700 underline" href={fileUrl(d.url)} target="_blank" rel="noreferrer">{d.name}</a> : d.name}</div>
              )) : <div className="text-slate-400">None uploaded</div>}
            </div>
            {p.verificationStatus === 'pending' && (
              <div className="mt-4 flex gap-2"><button className="btn-primary" onClick={() => decide(p._id, 'verified')}>Verify</button><button className="btn-danger" onClick={() => decide(p._id, 'rejected')}>Reject</button></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ServicesTab({ toast }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ title: '', category: CATEGORIES[0], price: '', description: '', image: '' });
  const load = () => api.get('/services').then((r) => setList(r.data.services)).catch(() => {});
  useEffect(() => { load(); }, []);
  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/services', form); toast('Service added', 'success'); setForm({ ...form, title: '', price: '', description: '', image: '' }); load(); } catch (e2) { toast(errMsg(e2), 'error'); }
  };
  const del = async (id) => { if (!window.confirm('Delete this service?')) return; await api.delete(`/services/${id}`); load(); };
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form onSubmit={add} className="card space-y-3 p-5">
        <div className="font-extrabold">Add service</div>
        <input className="input" placeholder="Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <input className="input" type="number" placeholder="Price (PKR)" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <input className="input" placeholder="Image URL (optional)" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
        <textarea className="input" rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button className="btn-primary w-full">Add</button>
      </form>
      <div className="card divide-y lg:col-span-2">
        {list.map((s) => (
          <div key={s._id} className="flex items-center justify-between gap-3 p-4 text-sm">
            <div><div className="font-semibold">{s.title}</div><div className="text-xs text-slate-500">{s.category} - PKR {s.price}</div></div>
            <button className="text-rose-600" onClick={() => del(s._id)}>Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function UsersTab() {
  const [rows, setRows] = useState([]);
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { api.get('/admin/users', { params: { role: role || undefined, q: q || undefined } }).then((r) => setRows(r.data.users)).catch(() => {}); }, [role, q]);
  return (
    <div>
      <div className="flex gap-3"><input className="input md:max-w-xs" placeholder="Search name/email" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input !w-auto" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option value="customer">Customers</option><option value="provider">Providers</option><option value="admin">Admins</option></select></div>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Area</th><th className="px-4 py-3">Wallet</th></tr></thead>
          <tbody>{rows.map((u) => <tr key={u._id} className="border-t"><td className="px-4 py-3">{u.name}</td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3 capitalize">{u.role}</td><td className="px-4 py-3">{u.area || '-'}</td><td className="px-4 py-3">PKR {u.wallet}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

// Customer service inbox: every customer / provider chat arrives here
function SupportTab({ tick, toast }) {
  const [threads, setThreads] = useState([]);
  const [active, setActive] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const bottom = useRef(null);

  const loadThreads = useCallback(() => api.get('/chat/threads').then((r) => setThreads(r.data.threads)).catch(() => {}), []);
  const loadMsgs = useCallback((id) => api.get(`/chat/threads/${id}`).then((r) => setMsgs(r.data.messages)).catch(() => {}), []);
  useEffect(() => { loadThreads(); if (active) loadMsgs(active.thread); }, [tick, active, loadThreads, loadMsgs]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !active) return;
    try { await api.post('/chat', { threadId: active.thread, text }); setText(''); loadMsgs(active.thread); loadThreads(); } catch (e2) { toast(errMsg(e2), 'error'); }
  };

  return (
    <div className="card grid h-[560px] overflow-hidden md:grid-cols-3">
      <div className="overflow-y-auto border-r">
        <div className="border-b p-4 font-extrabold">Conversations</div>
        {threads.length === 0 && <div className="p-4 text-sm text-slate-400">No messages yet.</div>}
        {threads.map((t) => (
          <button key={t.thread} onClick={() => setActive(t)} className={`block w-full border-b p-4 text-left hover:bg-slate-50 ${active?.thread === t.thread ? 'bg-brand-50' : ''}`}>
            <div className="flex justify-between"><span className="font-semibold">{t.user?.name || 'Unknown'}</span>{t.unread > 0 && <span className="rounded-full bg-rose-600 px-2 text-xs text-white">{t.unread}</span>}</div>
            <div className="text-xs capitalize text-slate-500">{t.user?.role}</div>
            <div className="truncate text-sm text-slate-600">{t.last}</div>
          </button>
        ))}
      </div>
      <div className="flex flex-col md:col-span-2">
        {!active ? <div className="grid flex-1 place-items-center text-slate-400">Select a conversation</div> : (
          <>
            <div className="border-b p-4 font-extrabold">{active.user?.name} <span className="text-sm font-normal capitalize text-slate-500">({active.user?.role}) {active.user?.phone}</span></div>
            <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-4">
              {msgs.map((m) => (
                <div key={m._id} className={`flex ${m.senderRole === 'admin' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${m.senderRole === 'admin' ? 'bg-brand-600 text-white' : 'bg-white shadow-sm'}`}>{m.text}<div className="mt-0.5 text-[10px] opacity-60">{new Date(m.createdAt).toLocaleTimeString()}</div></div>
                </div>
              ))}
              <div ref={bottom} />
            </div>
            <form onSubmit={send} className="flex gap-2 border-t p-3"><input className="input" placeholder="Reply to customer..." value={text} onChange={(e) => setText(e.target.value)} /><button className="btn-primary">Send</button></form>
          </>
        )}
      </div>
    </div>
  );
}
