import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext.jsx';

export default function Notifications() {
  const { tick, setUnread } = useAuth();
  const [items, setItems] = useState([]);

  const load = useCallback(() => {
    api.get('/notifications').then((r) => { setItems(r.data.notifications); setUnread(r.data.unread); }).catch(() => {});
  }, [setUnread]);
  useEffect(() => { load(); }, [load, tick]);

  const markOne = async (n) => {
    if (n.read) return;
    const { data } = await api.patch(`/notifications/${n._id}/read`);
    setItems((l) => l.map((x) => (x._id === n._id ? data.notification : x)));
    setUnread(data.unread);
  };
  const markAll = async () => {
    await api.patch('/notifications/read-all');
    setItems((l) => l.map((x) => ({ ...x, read: true })));
    setUnread(0);
  };

  const unread = items.filter((i) => !i.read).length;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Notifications {unread > 0 && <span className="ml-2 rounded-full bg-rose-600 px-2 py-0.5 align-middle text-sm text-white">{unread}</span>}</h1>
        {unread > 0 && <button className="btn-ghost" onClick={markAll}>Mark all as read</button>}
      </div>
      <div className="mt-6 space-y-3">
        {items.length === 0 && <div className="card p-10 text-center text-slate-500">No notifications yet.</div>}
        {items.map((n) => (
          <div key={n._id} onClick={() => markOne(n)} className={`card cursor-pointer p-4 ${n.read ? 'opacity-70' : 'border-brand-200 bg-brand-50/40'}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-bold">{!n.read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-brand-600" />}{n.title}</div>
                <div className="text-sm text-slate-600">{n.message}</div>
                <div className="mt-1 text-xs text-slate-400">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
              {n.booking && <Link onClick={(e) => e.stopPropagation()} to={`/booking/${n.booking}`} className="text-sm font-semibold text-brand-700">Open</Link>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
