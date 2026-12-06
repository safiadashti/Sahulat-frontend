import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { register, handleSubmit, setValue, formState: { errors } } = useForm();
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (v) => {
    setBusy(true); setErr('');
    try {
      const { data } = await api.post('/auth/login', v);
      login(data.token, data.user);
      nav(loc.state?.from || `/${data.user.role}`, { replace: true });
    } catch (e) { setErr(errMsg(e)); }
    setBusy(false);
  };

  const demo = (email) => { setValue('email', email); setValue('password', 'password123'); };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 md:grid-cols-2">
      <div className="hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-500 p-10 text-white md:block">
        <div className="text-3xl font-extrabold">Welcome back</div>
        <p className="urdu mt-3 leading-[2.2] text-brand-100">خوش آمدید! اپنے اکاؤنٹ میں لاگ ان کریں</p>
        <div className="mt-8 rounded-2xl bg-white/10 p-4 text-sm">
          <div className="mb-2 font-semibold">Demo accounts (password: password123)</div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => demo('customer@sahulat.pk')} className="rounded-lg bg-white/20 px-3 py-1.5 hover:bg-white/30">Customer</button>
            <button type="button" onClick={() => demo('provider@sahulat.pk')} className="rounded-lg bg-white/20 px-3 py-1.5 hover:bg-white/30">Provider</button>
            <button type="button" onClick={() => demo('admin@sahulat.pk')} className="rounded-lg bg-white/20 px-3 py-1.5 hover:bg-white/30">Admin</button>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-7">
        <h1 className="text-2xl font-extrabold">Login</h1>
        {err && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{err}</div>}
        <div>
          <label className="label">Email</label>
          <input className="input" type="email" {...register('email', { required: 'Email is required' })} />
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" {...register('password', { required: 'Password is required' })} />
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</button>
        <div className="text-center text-sm text-slate-500">
          New here? <Link className="font-semibold text-brand-700" to="/register">Create account</Link>
        </div>
        <div className="flex flex-wrap gap-2 md:hidden">
          <button type="button" onClick={() => demo('customer@sahulat.pk')} className="btn-ghost text-xs">Demo customer</button>
          <button type="button" onClick={() => demo('provider@sahulat.pk')} className="btn-ghost text-xs">Demo provider</button>
          <button type="button" onClick={() => demo('admin@sahulat.pk')} className="btn-ghost text-xs">Demo admin</button>
        </div>
      </form>
    </div>
  );
}
