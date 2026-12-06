import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';

export const CATEGORIES = ['Electrician', 'Plumber', 'Tutor', 'Appliance Repair', 'Health', 'Bills', 'Cleaning'];
export const AREAS = ['Gulshan-e-Iqbal', 'North Nazimabad', 'DHA', 'Clifton', 'Saddar', 'Korangi', 'Malir', 'Johar'];

export default function Register() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { role: 'customer' } });
  const { login } = useAuth();
  const nav = useNavigate();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const role = watch('role');

  const onSubmit = async (v) => {
    setBusy(true); setErr('');
    try {
      const { data } = await api.post('/auth/register', v);
      login(data.token, data.user);
      nav(`/${data.user.role}`, { replace: true });
    } catch (e) { setErr(errMsg(e)); }
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-7">
        <h1 className="text-2xl font-extrabold">Create your account</h1>
        {err && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</div>}

        <div className="grid grid-cols-3 gap-2">
          {['customer', 'provider', 'admin'].map((r) => (
            <label key={r} className={`cursor-pointer rounded-xl border p-3 text-center text-sm font-semibold capitalize ${role === r ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200'}`}>
              <input type="radio" value={r} className="hidden" {...register('role')} />
              {r}
            </label>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Full name</label>
            <input className="input" {...register('name', { required: 'Name is required' })} />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" placeholder="03XX-XXXXXXX" {...register('phone')} />
          </div>
        </div>
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" {...register('email', { required: 'Email is required' })} />
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label">Password (min 6)</label>
          <input className="input" type="password" {...register('password', { required: 'Password is required', minLength: { value: 6, message: 'At least 6 characters' } })} />
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
        </div>
        <div>
          <label className="label">Area</label>
          <select className="input" {...register('area')}>
            <option value="">Select area</option>
            {AREAS.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        {role === 'provider' && (
          <div>
            <label className="label">Your service category</label>
            <select className="input" {...register('category', { required: role === 'provider' })}>
              <option value="">Select category</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        )}
        {role === 'admin' && (
          <div>
            <label className="label">Admin invite code</label>
            <input className="input" {...register('inviteCode', { required: role === 'admin' })} />
            <p className="mt-1 text-xs text-slate-500">Admin accounts need a valid invite code.</p>
          </div>
        )}
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
        <div className="text-center text-sm text-slate-500">Already registered? <Link className="font-semibold text-brand-700" to="/login">Login</Link></div>
      </form>
    </div>
  );
}
