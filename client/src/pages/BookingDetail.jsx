import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge, { Stepper, VerifiedBadge } from '../components/StatusBadge.jsx';

const NEXT_PROVIDER = { Requested: 'Accepted', Accepted: 'On the way', 'On the way': 'In Progress', 'In Progress': 'Completed' };

export default function BookingDetail() {
  const { id } = useParams();
  const { user, tick, toast, refreshUser } = useAuth();
  const [b, setB] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  // One idempotency key per payment attempt: retries re-use it so the wallet is never charged twice
  const payKey = useRef(null);

  const load = useCallback(() => {
    api.get(`/bookings/${id}`).then((r) => setB(r.data.booking)).catch((e) => setErr(errMsg(e)));
  }, [id]);
  useEffect(() => { load(); }, [load, tick]);

  const setStatus = async (status) => {
    setBusy(true);
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      await load();
      refreshUser();
    } catch (e) { toast(errMsg(e), 'error'); }
    setBusy(false);
  };

  const pay = async () => {
    setBusy(true);
    if (!payKey.current) payKey.current = `pay-${id}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      const { data } = await api.post('/payments/pay', { bookingId: id }, { headers: { 'Idempotency-Key': payKey.current } });
      toast(data.replayed ? 'Already paid (no double charge)' : 'Payment successful', 'success');
      payKey.current = null;
      await load();
      refreshUser();
    } catch (e) { toast(errMsg(e), 'error'); }
    setBusy(false);
  };

  const review = async () => {
    try {
      await api.post(`/bookings/${id}/review`, { rating, comment });
      toast('Thanks for your review', 'success');
      load();
    } catch (e) { toast(errMsg(e), 'error'); }
  };

  if (err) return <div className="p-20 text-center text-rose-600">{err}</div>;
  if (!b) return <div className="p-20 text-center text-slate-500">Loading...</div>;

  const isCustomer = user.role === 'customer';
  const isProvider = user.role === 'provider';
  const isAdmin = user.role === 'admin';
  const next = NEXT_PROVIDER[b.status];
  const canCancel = (isCustomer && ['Requested', 'Accepted'].includes(b.status)) || (isAdmin && !['Completed', 'Cancelled'].includes(b.status));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-mono text-sm text-slate-500">{b.trackingNumber}</div>
            <h1 className="text-2xl font-extrabold">{b.serviceTitle}</h1>
            <div className="text-sm text-slate-500">{b.category} - {b.area}</div>
          </div>
          <StatusBadge status={b.status} />
        </div>

        <div className="mt-8"><Stepper status={b.status} /></div>

        <div className="mt-8 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="label">Address</div>{b.address}
            {b.scheduledAt && <div className="mt-2 text-slate-500">Scheduled: {new Date(b.scheduledAt).toLocaleString()}</div>}
            {b.notes && <div className="mt-2 text-slate-500">Note: {b.notes}</div>}
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="label">{isProvider ? 'Customer' : 'Provider'}</div>
            {isProvider || isAdmin ? <div>{b.customer?.name} {b.customer?.phone && `- ${b.customer.phone}`}</div> : null}
            {!isProvider && (b.provider ? <div className="flex items-center gap-2">{b.provider.name} {b.provider.verificationStatus === 'verified' && <VerifiedBadge small />} {b.provider.phone && <span className="text-slate-500">- {b.provider.phone}</span>}</div> : <div className="text-slate-500">Waiting for a provider to accept...</div>)}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="text-xl font-extrabold">PKR {b.amount.toLocaleString()}</div>
          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${b.paid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>{b.paid ? 'Paid' : 'Unpaid'}</span>
          <div className="ml-auto flex flex-wrap gap-2">
            {isCustomer && !b.paid && b.status !== 'Cancelled' && <button className="btn-primary" disabled={busy} onClick={pay}>Pay from wallet</button>}
            {b.paid && <Link to={`/receipt/${b._id}`} className="btn-dark">View receipt</Link>}
            {(isProvider || isAdmin) && next && <button className="btn-primary" disabled={busy} onClick={() => setStatus(next)}>Mark: {next}</button>}
            {canCancel && <button className="btn-danger" disabled={busy} onClick={() => window.confirm('Cancel this booking?') && setStatus('Cancelled')}>Cancel</button>}
          </div>
        </div>
        {isCustomer && !b.paid && b.status !== 'Cancelled' && <p className="mt-2 text-xs text-slate-500">Wallet balance: PKR {user.wallet?.toLocaleString()}. Clicking pay twice is safe - you are never charged twice.</p>}
      </div>

      {isCustomer && b.status === 'Completed' && !b.reviewed && (
        <div className="card mt-6 p-6">
          <h2 className="font-extrabold">Rate this service</h2>
          <div className="mt-2 flex gap-1 text-3xl">
            {[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setRating(n)} className={n <= rating ? 'text-amber-400' : 'text-slate-300'}>&#9733;</button>)}
          </div>
          <textarea className="input mt-3" rows={2} placeholder="Write a short review (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="btn-primary mt-3" onClick={review}>Submit review</button>
        </div>
      )}

      <div className="card mt-6 p-6">
        <h2 className="font-extrabold">Status history</h2>
        <ol className="mt-4 space-y-3 border-l-2 border-brand-100 pl-5">
          {[...b.history].reverse().map((h, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand-600" />
              <div className="flex flex-wrap items-center gap-2"><StatusBadge status={h.status} /><span className="text-xs text-slate-500">{new Date(h.at).toLocaleString()}</span></div>
              <div className="text-xs text-slate-500">{h.byName ? `by ${h.byName}` : ''} {h.note ? `- ${h.note}` : ''}</div>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-[11px] text-slate-400">History is permanent and cannot be edited.</p>
      </div>
    </div>
  );
}
