import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import api, { SOCKET_URL } from '../api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [unread, setUnread] = useState(0);
  const [tick, setTick] = useState(0); // bumps on any live event so pages can refetch
  const socketRef = useRef(null);

  const toast = useCallback((text, type = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const refreshUnread = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setUnread(data.unread);
    } catch {}
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {}
  }, []);

  // Load session
  useEffect(() => {
    const token = localStorage.getItem('sahulat_token');
    if (!token) return setLoading(false);
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => localStorage.removeItem('sahulat_token')).finally(() => setLoading(false));
  }, []);

  // Live connection: Socket.IO when available, otherwise polling every 8s (works on Vercel)
  useEffect(() => {
    if (!user) return;
    refreshUnread();
    let poll;
    if (SOCKET_URL) {
      const s = io(SOCKET_URL, { auth: { token: localStorage.getItem('sahulat_token') }, transports: ['websocket', 'polling'] });
      socketRef.current = s;
      setSocket(s);
      s.on('notification', (n) => {
        toast(`${n.title}: ${n.message || ''}`, 'info');
        setUnread((u) => u + 1);
        setTick((t) => t + 1);
      });
      ['booking:status', 'job:new', 'booking:update', 'chat:message'].forEach((ev) => s.on(ev, () => setTick((t) => t + 1)));
      s.on('connect_error', () => {
        // fall back to polling if the socket server is unreachable
        if (!poll) poll = setInterval(() => { setTick((t) => t + 1); refreshUnread(); }, 8000);
      });
    } else {
      poll = setInterval(() => { setTick((t) => t + 1); refreshUnread(); }, 8000);
    }
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
      socketRef.current = null;
      setSocket(null);
      if (poll) clearInterval(poll);
    };
  }, [user?._id]); // eslint-disable-line

  const login = (token, u) => {
    localStorage.setItem('sahulat_token', token);
    setUser(u);
  };
  const logout = () => {
    localStorage.removeItem('sahulat_token');
    setUser(null);
    setUnread(0);
  };

  return (
    <Ctx.Provider value={{ user, loading, login, logout, refreshUser, socket, toast, unread, setUnread, refreshUnread, tick }}>
      {children}
      <div className="fixed right-4 top-20 z-[60] flex w-80 max-w-[90vw] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`rounded-xl px-4 py-3 text-sm shadow-lg text-white ${t.type === 'error' ? 'bg-rose-600' : t.type === 'success' ? 'bg-brand-600' : 'bg-ink'}`}>
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
