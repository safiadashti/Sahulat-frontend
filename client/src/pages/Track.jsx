import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import StatusBadge, { Stepper } from '../components/StatusBadge.jsx';

// Public page (opened by the QR code on the receipt). Shows limited info only.
export default function Track() {
  const { tn } = useParams();
  const nav = useNavigate();
  const [input, setInput] = useState(tn || '');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!tn) return;
    setErr(''); setData(null);
    const load = () => api.get(`/public/track/${tn}`).then((r) => setData(r.data)).catch((e) => setErr(errMsg(e)));
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [tn]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-extrabold">Track your booking</h1>
      <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); input.trim() && nav(`/track/${input.trim().toUpperCase()}`); }}>
        <input className="input" placeholder="SH-2026-0001" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn-primary">Track</button>
      </form>
      {err && <div className="mt-6 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{err}</div>}
      {data && (
        <div className="card mt-6 p-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="font-mono text-sm text-slate-500">{data.trackingNumber}</div>
              <div className="text-xl font-extrabold">{data.serviceTitle}</div>
              <div className="text-sm text-slate-500">{data.category}</div>
            </div>
            <StatusBadge status={data.status} />
          </div>
          <div className="mt-8"><Stepper status={data.status} /></div>
          <ul className="mt-6 space-y-1 text-sm text-slate-600">
            {data.history.map((h, i) => <li key={i}>{h.status} - {new Date(h.at).toLocaleString()}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
