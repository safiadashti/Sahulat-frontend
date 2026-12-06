import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const CATS = [
  { name: 'Electrician', ur: 'الیکٹریشن', icon: '⚡', bg: 'from-amber-100 to-amber-50' },
  { name: 'Plumber', ur: 'پلمبر', icon: '🚿', bg: 'from-sky-100 to-sky-50' },
  { name: 'Tutor', ur: 'ٹیوٹر', icon: '📚', bg: 'from-violet-100 to-violet-50' },
  { name: 'Appliance Repair', ur: 'مرمت', icon: '🔧', bg: 'from-rose-100 to-rose-50' },
  { name: 'Health', ur: 'صحت', icon: '🩺', bg: 'from-emerald-100 to-emerald-50' },
  { name: 'Bills', ur: 'بل', icon: '💳', bg: 'from-indigo-100 to-indigo-50' },
  { name: 'Cleaning', ur: 'صفائی', icon: '🧹', bg: 'from-teal-100 to-teal-50' },
];

export default function Home() {
  const [services, setServices] = useState([]);
  useEffect(() => { api.get('/services').then((r) => setServices(r.data.services.slice(0, 6))).catch(() => {}); }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-brand-600 text-white">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">Pakistan's everyday services app</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-6xl">
              Har khidmat,<br /><span className="text-brand-100">ek app.</span>
            </h1>
            <p className="urdu mt-4 text-lg leading-[2.2] text-brand-100">گھر کی ہر سروس، ایک ہی جگہ</p>
            <p className="mt-2 max-w-lg text-brand-50/90">Book electricians, plumbers, home tutors, appliance repair, doctors and bill help. Verified providers, live tracking and wallet payment.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/services" className="btn bg-white text-brand-700 hover:bg-brand-50">Book a service</Link>
              <Link to="/register" className="btn border border-white/40 text-white hover:bg-white/10">Join as provider</Link>
            </div>
            <div className="mt-8 flex gap-8 text-sm">
              <div><div className="text-2xl font-extrabold">500+</div><div className="text-brand-100">Verified pros</div></div>
              <div><div className="text-2xl font-extrabold">Live</div><div className="text-brand-100">Job tracking</div></div>
              <div><div className="text-2xl font-extrabold">24/7</div><div className="text-brand-100">Chat support</div></div>
            </div>
          </div>
          <div className="relative hidden md:block">
            <img
              src="https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=75"
              alt="Home service professional"
              className="h-[420px] w-full rounded-3xl object-cover shadow-2xl ring-4 ring-white/20"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <div className="absolute -bottom-5 -left-5 rounded-2xl bg-white p-4 text-ink shadow-xl">
              <div className="text-xs text-slate-500">Booking SH-2026-0001</div>
              <div className="font-bold text-brand-700">On the way &rarr;</div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14">
        <h2 className="text-2xl font-extrabold md:text-3xl">What do you need today?</h2>
        <p className="text-slate-500">Choose a category to see services</p>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-7">
          {CATS.map((c) => (
            <Link key={c.name} to={`/services?category=${encodeURIComponent(c.name)}`} className={`card bg-gradient-to-br ${c.bg} p-4 text-center transition hover:-translate-y-1 hover:shadow-lg`}>
              <div className="text-3xl">{c.icon}</div>
              <div className="mt-2 text-sm font-semibold">{c.name}</div>
              <div className="urdu text-xs text-slate-500">{c.ur}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* Popular services */}
      {services.length > 0 && (
        <section className="mx-auto max-w-7xl px-4">
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-extrabold md:text-3xl">Popular services</h2>
            <Link to="/services" className="text-sm font-semibold text-brand-700">See all &rarr;</Link>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <Link to={`/book/${s._id}`} key={s._id} className="card overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
                <div className="h-40 bg-slate-100">
                  {s.image && <img src={s.image} alt={s.title} loading="lazy" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
                </div>
                <div className="p-4">
                  <div className="text-xs font-semibold text-brand-700">{s.category}</div>
                  <div className="font-bold">{s.title}</div>
                  <div className="mt-1 text-sm text-slate-500 line-clamp-2">{s.description}</div>
                  <div className="mt-3 font-extrabold">PKR {s.price.toLocaleString()}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="text-center text-2xl font-extrabold md:text-3xl">How Sahulat works</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-4">
          {[
            ['1', 'Choose service', 'Pick what you need and your area.'],
            ['2', 'Provider accepts', 'A verified provider takes your job.'],
            ['3', 'Track live', 'See On the way and In Progress instantly.'],
            ['4', 'Pay & review', 'Pay from wallet, get a receipt, rate the work.'],
          ].map(([n, t, d]) => (
            <div key={n} className="card p-5">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 font-bold text-white">{n}</div>
              <div className="mt-3 font-bold">{t}</div>
              <div className="text-sm text-slate-500">{d}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
