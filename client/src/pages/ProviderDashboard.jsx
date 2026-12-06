import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errMsg, fileUrl } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge, { VerifiedBadge } from '../components/StatusBadge.jsx';
import { CATEGORIES } from './Register.jsx';

const NEXT = { Accepted: 'On the way', 'On the way': 'In Progress', 'In Progress': 'Completed' };

export default function ProviderDashboard() {
  const { user, tick, toast, refreshUser } = useAuth();
  const [tab, setTab] = useState('open');
  const [open, setOpen] = useState([]);
  const [mine, setMine] = useState([]);
  const [files, setFiles] = useState([]);
  const [category, setCategory] = useState(user.category || '');
  const [bio, setBio] = useState(user.bio || '');
  const [busy, setBusy] = useState(false);

  const verified = user.verificationStatus === 'verified';

  const load = useCallback(() => {
    api.get('/bookings', { params: { scope: 'open' } }).then((r) => setOpen(r.data.bookings)).catch(() => {});
    api.get('/bookings').then((r) => setMine(r.data.bookings)).catch(() => {});
  }, []);
  useEffect(() => { load(); refreshUser(); }, [load, tick]); // eslint-disable-line

  const act = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      toast(`Marked as ${status}`, 'success');
      load(); refreshUser();
    } catch (e) { toast(errMsg(e), 'error'); load(); }
  };

  const apply = async (e) => {
    e.preventDefault();
    if (!files.length) return toast('Please choose at least one document', 'error');
    const fd = new FormData();
    files.forEach((f) => fd.append('documents', f));
    fd.append('category', category);
    fd.append('bio', bio);
    setBusy(true);
    try {
      await api.post('/providers/apply', fd);
      toast('Application submitted. Admin will review it.', 'success');
      setFiles([]);
      refreshUser();
    } catch (e2) { toast(errMsg(e2), 'error'); }
    setBusy(false);
  };

  const earned = mine.filter((b) => b.status === 'Completed' && b.paid).reduce((s, b) => s + b.amount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Provider dashboard</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-slate-500">{user.name} - {user.category || 'No category'} {verified && <VerifiedBadge />}</div>
        </div>
        <div className="card px-5 py-3 text-right"><div className="text-xs uppercase text-slate-500">Earnings (wallet)</div><div className="text-2xl font-extrabold">PKR {user.wallet?.toLocaleString()}</div></div>
      </div>

      {!verified && (
        <div className="card mt-6 border-amber-200 bg-amber-50 p-6">
          <div className="font-extrabold">
            {user.verificationStatus === 'pending' ? 'Your application is under review' : user.verificationStatus === 'rejected' ? 'Your application was rejected' : 'Get verified to receive jobs'}
          </div>
          {user.verificationStatus === 'rejected' && user.rejectionReason && <div className="mt-1 text-sm text-rose-700">Reason: {user.rejectionReason}</div>}
          {user.verificationStatus !== 'pending' && (
            <form onSubmit={apply} className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="label">Category</label>
                <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">Select</option>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Documents (CNIC, certificate) - PDF/JPG/PNG, max 5MB</label>
                <input className="input" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setFiles(Array.from(e.target.files))} />
              </div>
              <div className="md:col-span-2">
                <label className="label">About you</label>
                <textarea className="input" rows={2} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Experience, skills, area covered" />
              </div>
              <button className="btn-primary md:col-span-2" disabled={busy}>{busy ? 'Uploading...' : 'Submit for verification'}</button>
            </form>
          )}
          {user.verificationStatus === 'pending' && <div className="mt-2 text-sm text-slate-600">We will notify you as soon as the admin decides.</div>}
        </div>
      )}

      <div className="mt-8 flex gap-2">
        <button onClick={() => setTab('open')} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === 'open' ? 'bg-brand-600 text-white' : 'bg-white border'}`}>New jobs ({open.length})</button>
        <button onClick={() => setTab('mine')} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === 'mine' ? 'bg-brand-600 text-white' : 'bg-white border'}`}>My jobs ({mine.length})</button>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {tab === 'open' && open.length === 0 && <div className="card p-10 text-center text-slate-500 md:col-span-2">{verified ? 'No new jobs right now. New job alerts appear here live.' : 'Verification is required to see jobs.'}</div>}
        {tab === 'open' && open.map((b) => (
          <div key={b._id} className="card p-5">
            <div className="flex justify-between"><div className="font-mono text-xs text-slate-500">{b.trackingNumber}</div><StatusBadge status={b.status} /></div>
            <div className="font-bold">{b.serviceTitle}</div>
            <div className="text-sm text-slate-500">{b.area} - {b.address}</div>
            {b.notes && <div className="mt-1 text-sm text-slate-600">"{b.notes}"</div>}
            <div className="mt-3 flex items-center justify-between"><span className="font-extrabold">PKR {b.amount.toLocaleString()}</span><button className="btn-primary" onClick={() => act(b._id, 'Accepted')}>Accept job</button></div>
          </div>
        ))}
        {tab === 'mine' && mine.length === 0 && <div className="card p-10 text-center text-slate-500 md:col-span-2">You have not accepted any job yet.</div>}
        {tab === 'mine' && mine.map((b) => (
          <div key={b._id} className="card p-5">
            <div className="flex justify-between"><div className="font-mono text-xs text-slate-500">{b.trackingNumber}</div><StatusBadge status={b.status} /></div>
            <div className="font-bold">{b.serviceTitle}</div>
            <div className="text-sm text-slate-500">{b.customer?.name} {b.customer?.phone && `- ${b.customer.phone}`}</div>
            <div className="text-sm text-slate-500">{b.address}</div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-semibold">PKR {b.amount.toLocaleString()} - {b.paid ? 'Paid' : 'Unpaid'}</span>
              <div className="flex gap-2">
                <Link to={`/booking/${b._id}`} className="btn-ghost !py-2">Details</Link>
                {NEXT[b.status] && <button className="btn-primary !py-2" onClick={() => act(b._id, NEXT[b.status])}>{NEXT[b.status]}</button>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {user.role === 'provider' && mine.length > 0 && <div className="mt-6 text-sm text-slate-500">Completed paid jobs value: PKR {earned.toLocaleString()}</div>}
    </div>
  );
}
