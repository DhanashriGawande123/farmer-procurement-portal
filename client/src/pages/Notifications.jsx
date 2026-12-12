import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import useLiveRefresh from '../hooks/useLiveRefresh';
import { cropEmoji, cropName } from '../utils/helpers';

const ICON = {
  booked: '📝',
  arrived: '🚚',
  quality_checked: '🔍',
  weighed: '⚖️',
  payment_initiated: '💳',
  paid: '✅',
  rejected: '❌',
};

export default function Notifications() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setItems(data.items);
      api.patch('/notifications/read-all').catch(() => {});
    } catch {
      setError(t('somethingWrong'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useLiveRefresh(load);

  return (
    <div className="mx-auto min-h-screen max-w-md p-6">
      <Link to="/" className="mb-4 block text-lg font-semibold text-green-800">
        ← {t('home')}
      </Link>
      <h1 className="mb-5 text-2xl font-bold text-green-800">🔔 {t('notifications')}</h1>

      {error && <p className="mb-4 rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p>}
      {loading && <p className="text-lg">{t('loading')}</p>}
      {!loading && items.length === 0 && (
        <p className="rounded-xl bg-white p-4 text-lg shadow">{t('noNotifications')}</p>
      )}

      <div className="flex flex-col gap-3">
        {items.map((n) => (
          <div
            key={n._id}
            className={`rounded-2xl p-4 shadow ${n.read ? 'bg-white' : 'bg-yellow-50 ring-2 ring-yellow-300'}`}
          >
            <p className="text-lg font-bold">
              {ICON[n.status] || '🔔'} {t(`status.${n.status}`)}
            </p>
            <p className="mt-1 text-gray-700">{t(`statusMsg.${n.status}`)}</p>
            <p className="mt-2 text-sm text-gray-600">
              {n.booking?.crop && `${cropEmoji(n.booking.crop.name)} ${cropName(n.booking.crop, lang)} · `}
              {t('token')} {n.tokenNumber}
            </p>
            <p className="text-xs text-gray-500">{new Date(n.createdAt).toLocaleString('en-IN')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}