import { useEffect, useRef, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext.jsx';

const FAQ = [
  { q: 'booking', a: 'To book: open Services, choose a service, enter your address and confirm. You can track it live from your dashboard.' },
  { q: 'pay', a: 'Pay from your Sahulat Wallet on the booking page. Retrying a payment never charges you twice. Top up from the customer dashboard.' },
  { q: 'cancel', a: 'You can cancel while a booking is Requested or Accepted. Paid bookings are refunded to your wallet automatically.' },
  { q: 'provider', a: 'To work as a provider, register as Provider, upload your documents, and wait for admin verification.' },
];

// Floating help chat: customers/providers talk to customer service (admin team). Admin replies from the dashboard.
export default function ChatWidget() {
  const { user, tick } = useAuth();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const bottom = useRef(null);

  const canChat = user && user.role !== 'admin';

  useEffect(() => {
    if (!open || !canChat) return;
    api.get('/chat/mine').then((r) => setMsgs(r.data.messages)).catch(() => {});
  }, [open, tick, canChat]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, open]);

  const send = async (e, preset) => {
    e?.preventDefault();
    const t = (preset || text).trim();
    if (!t) return;
    setBusy(true); setErr('');
    try {
      const { data } = await api.post('/chat', { text: t });
      setMsgs((m) => [...m, data.message]);
      setText('');
    } catch (e2) { setErr(errMsg(e2)); }
    setBusy(false);
  };

  const faq = (item) => {
    setMsgs((m) => [...m, { _id: 'f' + Math.random(), senderRole: 'customer', text: `Help: ${item.q}`, local: true }, { _id: 'b' + Math.random(), senderRole: 'admin', senderName: 'Sahulat Bot', text: item.a, local: true }]);
  };

  if (user?.role === 'admin') return null; // admins use the Support tab in the dashboard

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-5 right-5 z-50 grid h-14 w-14 place-items-center rounded-full bg-brand-600 text-white shadow-xl shadow-brand-600/40 transition hover:scale-105"
        aria-label="Open help chat"
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 6L6 18M6 6l12 12"/></svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        )}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[480px] w-[360px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="bg-gradient-to-r from-brand-700 to-brand-500 p-4 text-white">
            <div className="font-bold">Sahulat Help Centre</div>
            <div className="text-xs text-brand-100">Customer service replies here. Aap Urdu ya English mein likh sakte hain.</div>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50 p-3">
            {msgs.length === 0 && <div className="rounded-xl bg-white p-3 text-sm text-slate-600">Assalam o Alaikum! Tell us your problem about a booking, payment, tutor, plumber, electrician or repair. We will help you.</div>}
            {msgs.map((m) => {
              const mine = m.senderRole !== 'admin';
              return (
                <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-brand-600 text-white' : 'bg-white text-ink shadow-sm'}`}>
                    {!mine && <div className="mb-0.5 text-[10px] font-bold text-brand-700">{m.senderName || 'Support'}</div>}
                    {m.text}
                  </div>
                </div>
              );
            })}
            <div ref={bottom} />
          </div>

          {!canChat ? (
            <div className="space-y-2 border-t p-3 text-sm">
              <div className="text-slate-600">Please login to chat with customer service.</div>
              <div className="flex flex-wrap gap-1.5">
                {FAQ.map((f) => <button key={f.q} onClick={() => faq(f)} className="rounded-full border px-2.5 py-1 text-xs hover:bg-slate-100">{f.q}</button>)}
              </div>
              <a href="/login" className="btn-primary w-full">Login to chat</a>
            </div>
          ) : (
            <form onSubmit={send} className="border-t p-3">
              <div className="mb-2 flex flex-wrap gap-1.5">
                {FAQ.map((f) => <button type="button" key={f.q} onClick={() => faq(f)} className="rounded-full border px-2.5 py-1 text-xs hover:bg-slate-100">{f.q}</button>)}
              </div>
              {err && <div className="mb-1 text-xs text-rose-600">{err}</div>}
              <div className="flex gap-2">
                <input className="input" placeholder="Type your problem..." value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} />
                <button className="btn-primary" disabled={busy}>Send</button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}
