import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ChatWidget from './components/ChatWidget.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Services from './pages/Services.jsx';
import BookService from './pages/BookService.jsx';
import CustomerDashboard from './pages/CustomerDashboard.jsx';
import ProviderDashboard from './pages/ProviderDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import BookingDetail from './pages/BookingDetail.jsx';
import Receipt from './pages/Receipt.jsx';
import Track from './pages/Track.jsx';
import Notifications from './pages/Notifications.jsx';

function Protected({ roles, children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="p-20 text-center text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function DashboardRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/services" element={<Services />} />
          <Route path="/track" element={<Track />} />
          <Route path="/track/:tn" element={<Track />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />
          <Route path="/book/:id" element={<Protected roles={['customer']}><BookService /></Protected>} />
          <Route path="/customer" element={<Protected roles={['customer']}><CustomerDashboard /></Protected>} />
          <Route path="/provider" element={<Protected roles={['provider']}><ProviderDashboard /></Protected>} />
          <Route path="/admin" element={<Protected roles={['admin']}><AdminDashboard /></Protected>} />
          <Route path="/booking/:id" element={<Protected><BookingDetail /></Protected>} />
          <Route path="/receipt/:id" element={<Protected><Receipt /></Protected>} />
          <Route path="/notifications" element={<Protected><Notifications /></Protected>} />
          <Route path="*" element={<div className="p-20 text-center text-slate-500">Page not found</div>} />
        </Routes>
      </main>
      <Footer />
      <ChatWidget />
    </div>
  );
}
