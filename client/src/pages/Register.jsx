import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DobInput, { dobToIso } from '../components/DobInput';

const input = 'h-14 w-full rounded-xl border-2 border-green-700 bg-white px-3 text-xl';

export default function Register() {
  const { t, i18n } = useTranslation();
  const { saveLogin } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', village: '' });
  const [dob, setDob] = useState({ d: '', m: '', y: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const dobIso = dobToIso(dob);
    if (!form.name.trim() || !form.email.trim() || !dobIso) return setError(t('fillAll'));

    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/auth/register', {
        ...form,
        dob: dobIso,
        language: i18n.language,
      });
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
      <h1 className="mb-6 mt-4 text-center text-3xl font-bold text-green-800">🌾 {t('register')}</h1>

      <form onSubmit={submit} className="flex flex-col gap-5">
        <div>
          <label className="mb-1 block font-semibold">👤 {t('name')}</label>
          <input className={input} value={form.name} onChange={set('name')} />
        </div>

        <div>
          <label className="mb-1 block font-semibold">✉️ {t('email')}</label>
          <input
            className={input}
            type="email"
            inputMode="email"
            autoCapitalize="none"
            value={form.email}
            onChange={set('email')}
          />
        </div>

        <div>
          <label className="mb-1 block font-semibold">🏡 {t('village')}</label>
          <input className={input} value={form.village} onChange={set('village')} />
        </div>

        <DobInput value={dob} onChange={setDob} />

        {error && <p className="rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p>}

        <button
          disabled={loading}
          className="h-16 rounded-2xl bg-green-700 text-2xl font-bold text-white disabled:opacity-60"
        >
          {loading ? t('wait') : t('register')}
        </button>

        <Link to="/login" className="text-center text-lg font-semibold text-green-800 underline">
          {t('haveAccount')}
        </Link>
      </form>
    </div>
  );
}