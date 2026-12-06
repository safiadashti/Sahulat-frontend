import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api';
import { CATEGORIES } from './Register.jsx';

export default function Services() {
  const [sp, setSp] = useSearchParams();
  const category = sp.get('category') || '';
  const [q, setQ] = useState('');
  const [list, setList] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (category) params.category = category;
    if (q) params.q = q;
    api.get('/services', { params }).then((r) => setList(r.data.services)).catch(() => {}).finally(() => setLoading(false));
  }, [category, q]);

  useEffect(() => {
    api.get('/services/providers/verified', { params: category ? { category } : {} }).then((r) => setProviders(r.data.providers)).catch(() => {});
  }, [category]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-extrabold">Services</h1>
      <div className="mt-5 flex flex-col gap-3 md:flex-row">
        <input className="input md:max-w-sm" placeholder="Search services..." value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setSp({})} className={`rounded-full border px-3 py-1.5 text-sm ${!category ? 'border-brand-600 bg-brand-600 text-white' : 'bg-white'}`}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c} onClick={() => setSp({ category: c })} className={`rounded-full border px-3 py-1.5 text-sm ${category === c ? 'border-brand-600 bg-brand-600 text-white' : 'bg-white'}`}>{c}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500">Loading services...</div>
      ) : list.length === 0 ? (
        <div className="py-20 text-center text-slate-500">No services found.</div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((s) => (
            <div key={s._id} className="card flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
              <div className="h-40 bg-slate-100">
                {s.image && <img src={s.image} alt={s.title} loading="lazy" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="text-xs font-semibold text-brand-700">{s.category}</div>
                <div className="font-bold leading-snug">{s.title}</div>
                {s.titleUr && <div className="urdu text-sm text-slate-500">{s.titleUr}</div>}
                <div className="mt-1 flex-1 text-sm text-slate-500">{s.description}</div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="font-extrabold">PKR {s.price.toLocaleString()}</div>
                  <Link to={`/book/${s._id}`} className="btn-primary !py-2">Book now</Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {providers.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-extrabold">Verified providers {category && `- ${category}`}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {providers.map((p) => (
              <div key={p._id} className="card p-4">
                <div className="flex items-center justify-between">
                  <div className="font-bold">{p.name}</div>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">&#10003; Verified</span>
                </div>
                <div className="text-xs text-slate-500">{p.category} - {p.area}</div>
                <div className="mt-2 text-sm text-slate-600">{p.bio}</div>
                <div className="mt-2 text-sm font-semibold">&#9733; {p.ratingAvg || 'New'} {p.ratingCount > 0 && <span className="font-normal text-slate-400">({p.ratingCount})</span>}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
