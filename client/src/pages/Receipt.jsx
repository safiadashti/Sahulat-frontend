import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import api, { errMsg } from '../api';

export default function Receipt() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get(`/payments/receipt/${id}`).then((r) => setData(r.data)).catch((e) => setErr(errMsg(e)));
  }, [id]);

  if (err) return <div className="p-20 text-center text-rose-600">{err}</div>;
  if (!data) return <div className="p-20 text-center text-slate-500">Loading...</div>;
  const { booking: b, payment: p } = data;
  const trackUrl = `${window.location.origin}/track/${b.trackingNumber}`;

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <div className="card overflow-hidden" id="receipt">
        <div className="bg-gradient-to-r from-brand-700 to-brand-500 p-6 text-white">
          <div className="text-xs uppercase tracking-widest text-brand-100">Payment receipt</div>
          <div className="mt-1 text-2xl font-extrabold">Sahulat<span className="text-brand-100">.</span></div>
        </div>
        <div className="space-y-3 p-6 text-sm">
          {[
            ['Receipt no.', p.receiptNumber],
            ['Tracking no.', b.trackingNumber],
            ['Service', b.serviceTitle],
            ['Customer', b.customer?.name],
            ['Provider', b.provider?.name || 'Not assigned'],
            ['Method', p.method],
            ['Date', new Date(p.createdAt).toLocaleString()],
            ['Status', p.status],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-dashed border-slate-200 pb-2">
              <span className="text-slate-500">{k}</span><span className="font-semibold">{v}</span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 text-lg font-extrabold"><span>Total paid</span><span>PKR {p.amount.toLocaleString()}</span></div>
          <div className="flex flex-col items-center gap-2 pt-4">
            <QRCodeSVG value={trackUrl} size={128} />
            <div className="text-xs text-slate-500">Scan to track this booking</div>
          </div>
        </div>
      </div>
      <div className="mt-5 flex gap-3 print:hidden">
        <button className="btn-primary flex-1" onClick={() => window.print()}>Print / Save PDF</button>
        <Link to={`/booking/${b._id}`} className="btn-ghost flex-1">Back to booking</Link>
      </div>
    </div>
  );
}
