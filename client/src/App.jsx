import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import LanguagePicker from './pages/LanguagePicker';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import BookSlot from './pages/BookSlot';
import MyBookings from './pages/MyBookings';
import Notifications from './pages/Notifications';
import StaffLogin from './pages/StaffLogin';
import AdminDashboard from './pages/AdminDashboard';
import OfficerDashboard from './pages/OfficerDashboard';

// roles: which roles may open this page
function Protected({ children, roles }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to={localStorage.getItem('lang') ? '/login' : '/language'} replace />;
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

// "/" shows the public info page to visitors and each role's own home to logged-in users
function Root() {
  const { user } = useAuth();
  if (!user) return <Landing />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'officer') return <Navigate to="/officer" replace />;
  return <Home />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Root />} />
      <Route path="/language" element={<LanguagePicker />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/staff-login" element={<StaffLogin />} />
      <Route
        path="/admin"
        element={
          <Protected roles={['admin']}>
            <AdminDashboard />
          </Protected>
        }
      />
      <Route
        path="/officer"
        element={
          <Protected roles={['officer']}>
            <OfficerDashboard />
          </Protected>
        }
      />
      <Route
        path="/book"
        element={
          <Protected roles={['farmer']}>
            <BookSlot />
          </Protected>
        }
      />
      <Route
        path="/bookings"
        element={
          <Protected roles={['farmer']}>
            <MyBookings />
          </Protected>
        }
      />
      <Route
        path="/notifications"
        element={
          <Protected roles={['farmer']}>
            <Notifications />
          </Protected>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}