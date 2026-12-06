import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';
import { AREAS } from './Register.jsx';

export default function BookService() {
  const { id } = useParams();
  const { user, toast } = useAuth();
  const nav = useNavigate();
  const [service, setService] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { area: user?.area || '' } });

  useEffect(() => {
    api.get('/services').then((r) => setService(r.data.services.find((s) => s._id === id) || false)).catch((e) => setErr(errMsg(e)));
  }, [id]);

  const onSubmit = async (v) => {
    setBusy(true); setErr('');
    try {
      const { data } = await api.post('/bookings', { serviceId: id, ...v });
      toast(`Booking ${data.booking.trackingNumber} created`, 'success');
      nav(`/booking/${data.booking._id}`);
    } catch (e) { setErr(errMsg(e)); }
    setBusy(false);
  };

  if (service === null) return <div className="p-20 text-center text-slate-500">{err || 'Loading...'}</div>;
  if (service === false) return <div className="p-20 text-center text-slate-500">Service not found.</div>;

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-5">
      <div className="card overflow-hidden md:col-span-2">
        <div className="h-48 bg-slate-100">{service.image && <img src={service.image} alt={service.title} className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}</div>
        <div className="p-5">
          <div className="text-xs font-semibold text-brand-700">{service.category}</div>
          <div className="text-lg font-bold">{service.title}</div>
          <p className="mt-1 text-sm text-slate-500">{service.description}</p>
          <div className="mt-4 text-2xl font-extrabold">PKR {service.price.toLocaleString()}</div>
          <div className="mt-1 text-xs text-slate-500">Wallet balance: PKR {user?.wallet?.toLocaleString()}</div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6 md:col-span-3">
        <h1 className="text-xl font-extrabold">Booking details</h1>
        {err && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</div>}
        <div>
          <label className="label">Area</label>
          <select className="input" {...register('area', { required: 'Select your area' })}>
            <option value="">Select area</option>
            {AREAS.map((a) => <option key={a}>{a}</option>)}
          </select>
          {errors.area && <p className="mt-1 text-xs text-rose-600">{errors.area.message}</p>}
        </div>
        <div>
          <label className="label">Full address</label>
          <input className="input" placeholder="House, street, landmark" {...register('address', { required: 'Address is required' })} />
          {errors.address && <p className="mt-1 text-xs text-rose-600">{errors.address.message}</p>}
        </div>
        <div>
          <label className="label">Preferred date &amp; time</label>
          <input className="input" type="datetime-local" {...register('scheduledAt')} />
        </div>
        <div>
          <label className="label">Describe the problem</label>
          <textarea className="input" rows={3} placeholder="e.g. AC is not cooling..." {...register('notes')} />
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Booking...' : 'Confirm booking'}</button>
        <p className="text-center text-xs text-slate-500">You can pay from your Sahulat Wallet after booking.</p>
      </form>
    </div>
  );
}
