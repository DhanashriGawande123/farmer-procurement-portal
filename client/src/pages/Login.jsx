import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DobInput, { dobToIso } from '../components/DobInput';

const input = 'h-14 w-full rounded-xl border-2 border-green-700 bg-white px-3 text-xl';

export default function Login() {
  const { t } = useTranslation();
  const { saveLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [dob, setDob] = useState({ d: '', m: '', y: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const dobIso = dobToIso(dob);
    if (!email.trim() || !dobIso) return setError(t('fillAll'));

    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/login', { email, dob: dobIso });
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
      <h1 className="mb-6 mt-8 text-center text-3xl font-bold text-green-800">🌾 {t('login')}</h1>

      <form onSubmit={submit} className="flex flex-col gap-5">
        <div>
          <label className="mb-1 block font-semibold">✉️ {t('email')}</label>
          <input
            className={input}
            type="email"
            inputMode="email"
            autoCapitalize="none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <DobInput value={dob} onChange={setDob} />

        {error && <p className="rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p>}

        <button
          disabled={loading}
          className="h-16 rounded-2xl bg-green-700 text-2xl font-bold text-white disabled:opacity-60"
        >
          {loading ? t('wait') : t('login')}
        </button>

        <Link to="/register" className="text-center text-lg font-semibold text-green-800 underline">
          {t('noAccount')}
        </Link>

        <Link to="/staff-login" className="mt-4 text-center text-sm text-gray-500 underline">
          {t('staffLogin', 'Officer / Admin login')}
        </Link>
      </form>
    </div>
  );
}