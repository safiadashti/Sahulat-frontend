const colors = {
  Requested: 'bg-amber-100 text-amber-800',
  Accepted: 'bg-sky-100 text-sky-800',
  'On the way': 'bg-indigo-100 text-indigo-800',
  'In Progress': 'bg-violet-100 text-violet-800',
  Completed: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-rose-100 text-rose-800',
};

export default function StatusBadge({ status }) {
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${colors[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>;
}

export function VerifiedBadge({ small }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-brand-50 font-semibold text-brand-700 ${small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'}`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 2.1 3.2-.3 1 3 2.7 1.8-1 3.1 1 3.1-2.7 1.8-1 3-3.2-.3L12 22l-2.4-2.1-3.2.3-1-3-2.7-1.8 1-3.1-1-3.1 2.7-1.8 1-3 3.2.3L12 2zm-1.2 13.6l5-5-1.4-1.4-3.6 3.6-1.6-1.6-1.4 1.4 3 3z"/></svg>
      Verified
    </span>
  );
}

export const STEPS = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];

export function Stepper({ status }) {
  if (status === 'Cancelled') return <div className="rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700">This booking was cancelled.</div>;
  const idx = STEPS.indexOf(status);
  return (
    <div className="flex items-center">
      {STEPS.map((s, i) => (
        <div key={s} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center">
            <div className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${i <= idx ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-500'}`}>{i < idx ? '✓' : i + 1}</div>
            <div className={`mt-1 w-16 text-center text-[10px] leading-tight ${i <= idx ? 'font-semibold text-brand-700' : 'text-slate-400'}`}>{s}</div>
          </div>
          {i < STEPS.length - 1 && <div className={`mx-1 mb-5 h-1 flex-1 rounded ${i < idx ? 'bg-brand-600' : 'bg-slate-200'}`} />}
        </div>
      ))}
    </div>
  );
}
