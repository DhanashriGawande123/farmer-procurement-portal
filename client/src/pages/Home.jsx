import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import useLiveRefresh from '../hooks/useLiveRefresh';

const LANGS = [
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'en', label: 'EN' },
];

export default function Home() {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);

  const loadUnread = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications/unread-count');
      setUnread(data.count);
    } catch {
      /* ignore: the badge is not critical */
    }
  }, []);

  useEffect(() => {
    loadUnread();
  }, [loadUnread]);

  useLiveRefresh(loadUnread);

  const changeLang = (code) => {
    localStorage.setItem('lang', code);
    i18n.changeLanguage(code);
  };

  return (
    <div className="mx-auto min-h-screen max-w-md p-6">
      <div className="flex justify-end gap-2">
        {LANGS.map((l) => (
          <button
            key={l.code}
            onClick={() => changeLang(l.code)}
            className={`rounded-lg px-3 py-1 text-base font-semibold ${
              i18n.language === l.code ? 'bg-green-700 text-white' : 'bg-white text-green-800 shadow'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      <h1 className="mt-6 text-3xl font-bold text-green-800">
        🙏 {t('hello')}, {user.name}
      </h1>

      <Link
        to="/book"
        className="mt-8 flex h-24 items-center justify-center gap-3 rounded-2xl bg-green-700 text-2xl font-bold text-white active:bg-green-900"
      >
        🌾 {t('bookSlot')}
      </Link>

      <Link
        to="/bookings"
        className="mt-4 flex h-24 items-center justify-center gap-3 rounded-2xl border-2 border-green-700 bg-white text-2xl font-bold text-green-800"
      >
        📋 {t('myBookings')}
      </Link>

      <Link
        to="/notifications"
        className="mt-4 flex h-20 items-center justify-center gap-3 rounded-2xl border-2 border-green-700 bg-white text-2xl font-bold text-green-800"
      >
        🔔 {t('notifications')}
        {unread > 0 && (
          <span className="rounded-full bg-red-600 px-3 py-1 text-lg text-white">{unread}</span>
        )}
      </Link>

      <button
        onClick={logout}
        className="mt-10 h-14 w-full rounded-2xl border-2 border-red-600 text-xl font-bold text-red-600"
      >
        {t('logout')}
      </button>
    </div>
  );
}