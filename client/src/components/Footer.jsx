import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <div className="text-xl font-extrabold text-white">Sahulat<span className="text-brand-500">.</span></div>
          <p className="mt-3 max-w-sm text-sm text-slate-400">
            Ek app, har khidmat. Book electricians, plumbers, tutors, appliance repair, doctors and more, in Urdu or English.
          </p>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold text-white">Explore</div>
          <ul className="space-y-2 text-sm">
            <li><Link to="/services" className="hover:text-white">All services</Link></li>
            <li><Link to="/track" className="hover:text-white">Track a booking</Link></li>
            <li><Link to="/register" className="hover:text-white">Become a provider</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold text-white">Support</div>
          <p className="text-sm text-slate-400">Need help? Use the chat button at the bottom right to reach our customer service team.</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">
        &copy; 2026 Sahulat - FemHack 2026 demo project. Wallet payments are simulated.
      </div>
    </footer>
  );
}
