import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const input = 'h-14 w-full rounded-xl border-2 border-green-700 bg-white px-3 text-xl';

export default function StaffLogin() {
  const { saveLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError('Please fill in all details');

    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/staff-login', { email, password });
      saveLogin(data);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-md p-6">
      <h1 className="mb-6 mt-8 text-center text-3xl font-bold text-green-800">👮 Officer / Admin Login</h1>

      <form onSubmit={submit} className="flex flex-col gap-5">
        <div>
          <label className="mb-1 block font-semibold">✉️ Email</label>
          <input
            className={input}
            type="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block font-semibold">🔒 Password</label>
          <input
            className={input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && <p className="rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p>}

        <button
          disabled={loading}
          className="h-16 rounded-2xl bg-green-700 text-2xl font-bold text-white disabled:opacity-60"
        >
          {loading ? 'Please wait...' : 'Login'}
        </button>

        <Link to="/login" className="text-center text-lg font-semibold text-green-800 underline">
          ← Farmer login
        </Link>
      </form>
    </div>
  );
}