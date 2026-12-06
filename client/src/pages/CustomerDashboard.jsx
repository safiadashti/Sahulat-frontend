import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge, { VerifiedBadge } from '../components/StatusBadge.jsx';

export default function CustomerDashboard() {
  const { user, refreshUser, tick, toast } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState(1000);

  const load = useCallback(() => {
    api.get('/bookings', { params: status ? { status } : {} }).then((r) => setBookings(r.data.bookings)).catch(() => {}).finally(() => setLoading(false));
  }, [status]);

  useEffect(() => { load(); }, [load, tick]);

  const topup = async () => {
    try {
      await api.post('/payments/topup', { amount });
      await refreshUser();
      toast(`PKR ${amount} added to wallet`, 'success');
    } catch (e) { toast(errMsg(e), 'error'); }
  };

  const active = bookings.filter((b) => !['Completed', 'Cancelled'].includes(b.status)).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Hello, {user.name.split(' ')[0]}</h1>
          <p className="text-slate-500">Manage your bookings and wallet.</p>
        </div>
        <Link to="/services" className="btn-primary">+ New booking</Link>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="card bg-gradient-to-br from-brand-700 to-brand-500 p-5 text-white">
          <div className="text-xs uppercase tracking-wide text-brand-100">Sahulat Wallet</div>
          <div className="mt-1 text-3xl font-extrabold">PKR {user.wallet?.toLocaleString()}</div>
          <div className="mt-3 flex gap-2">
            <input type="number" min="100" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-28 rounded-lg bg-white/20 px-3 py-1.5 text-sm text-white outline-none placeholder:text-white/60" />
            <button onClick={topup} className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-brand-700">Top up</button>
          </div>
          <div className="mt-1 text-[11px] text-brand-100">Simulated money for demo</div>
        </div>
        <div className="card p-5"><div className="text-xs uppercase text-slate-500">Active bookings</div><div className="mt-1 text-3xl font-extrabold">{active}</div></div>
        <div className="card p-5"><div className="text-xs uppercase text-slate-500">Total bookings</div><div className="mt-1 text-3xl font-extrabold">{bookings.length}</div></div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold">My bookings</h2>
        <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {loading ? <div className="py-16 text-center text-slate-500">Loading...</div> : bookings.length === 0 ? (
        <div className="card mt-4 p-10 text-center text-slate-500">No bookings yet. <Link to="/services" className="font-semibold text-brand-700">Book your first service</Link></div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {bookings.map((b) => (
            <Link key={b._id} to={`/booking/${b._id}`} className="card p-5 transition hover:shadow-lg">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-mono text-slate-500">{b.trackingNumber}</div>
                  <div className="font-bold">{b.serviceTitle}</div>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="mt-2 text-sm text-slate-500">{b.area} - {new Date(b.createdAt).toLocaleDateString()}</div>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="font-extrabold">PKR {b.amount.toLocaleString()}</span>
                <span className={b.paid ? 'font-semibold text-brand-700' : 'font-semibold text-amber-600'}>{b.paid ? 'Paid' : 'Unpaid'}</span>
              </div>
              {b.provider && <div className="mt-2 flex items-center gap-2 text-sm text-slate-600">{b.provider.name} {b.provider.verificationStatus === 'verified' && <VerifiedBadge small />}</div>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
