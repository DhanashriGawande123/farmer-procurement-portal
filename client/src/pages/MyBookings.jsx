import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import StatusTracker from '../components/StatusTracker';
import useLiveRefresh from '../hooks/useLiveRefresh';
import { cropEmoji, cropName, formatDate, speak } from '../utils/helpers';

export default function MyBookings() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/bookings/mine');
      setItems(data.items);
      setError('');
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

  const cancel = async (id) => {
    if (!window.confirm(t('cancelConfirm'))) return;
    try {
      await api.patch(`/bookings/${id}/cancel`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || t('somethingWrong'));
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-md p-6">
      <Link to="/" className="mb-4 block text-lg font-semibold text-green-800">
        ← {t('home')}
      </Link>
      <h1 className="mb-5 text-2xl font-bold text-green-800">📋 {t('myBookings')}</h1>

      {error && <p className="mb-4 rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p>}
      {loading && <p className="text-lg">{t('loading')}</p>}

      {!loading && items.length === 0 && (
        <div className="rounded-xl bg-white p-4 text-lg shadow">
          <p>{t('noBookings')}</p>
          <Link
            to="/book"
            className="mt-4 flex h-14 items-center justify-center rounded-2xl bg-green-700 text-xl font-bold text-white"
          >
            🌾 {t('bookSlot')}
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-4">
        {items.map((b) => {
          const inactive = b.status === 'rejected' || b.status === 'cancelled';
          const statusText = t(`status.${b.status}`);
          const message = t(`statusMsg.${b.status}`);

          return (
            <div key={b._id} className="rounded-2xl bg-white p-4 shadow">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-2xl font-bold">
                    {cropEmoji(b.crop?.name)} {cropName(b.crop, lang)}
                  </p>
                  <p>🏢 {b.center?.name}</p>
                  <p>📅 {formatDate(b.slotDate, lang)}</p>
                  <p>⚖️ {b.quantity} {t('quintalShort')}</p>
                  {b.finalWeight && <p>✅ {t('finalWeight')}: {b.finalWeight} {t('quintalShort')}</p>}
                  {b.amount && <p>💰 {t('amount')}: ₹{b.amount.toLocaleString('en-IN')}</p>}
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">{t('token')}</p>
                  <p className="text-5xl font-extrabold text-green-700">{b.tokenNumber}</p>
                </div>
              </div>

              <div className="mt-4">
                {inactive ? (
                  <div
                    className={`rounded-xl p-3 font-semibold ${
                      b.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {b.status === 'rejected' ? '❌' : '🚫'} {statusText}
                    {b.status === 'rejected' && b.rejectionReason && (
                      <p className="mt-1 font-normal">
                        {t('reason')}: {b.rejectionReason}
                      </p>
                    )}
                  </div>
                ) : (
                  <StatusTracker status={b.status} />
                )}
              </div>

              <p className="mt-3 text-lg font-bold">{statusText}</p>
              <p className="text-gray-700">{message}</p>

              {b.queue && (
                <div className="mt-3 rounded-xl bg-yellow-50 p-3">
                  {b.queue.ahead === 0 ? (
                    <p className="text-lg font-bold text-green-800">🔔 {t('yourTurnNear')}</p>
                  ) : (
                    <>
                      <p className="text-lg font-semibold">👥 {t('aheadOfYou', { count: b.queue.ahead })}</p>
                      <p className="text-lg font-semibold">⏱️ {t('estimatedWait', { minutes: b.queue.waitMinutes })}</p>
                      <p className="text-sm text-gray-600">{t('waitNote')}</p>
                    </>
                  )}
                </div>
              )}

              <div className="mt-3 flex gap-3">
                <button
                  onClick={() => speak(`${statusText}. ${message}`, lang)}
                  className="h-12 flex-1 rounded-xl border-2 border-green-700 text-lg font-bold text-green-800"
                >
                  🔊 {t('listen')}
                </button>
                {b.status === 'booked' && (
                  <button
                    onClick={() => cancel(b._id)}
                    className="h-12 flex-1 rounded-xl border-2 border-red-600 text-lg font-bold text-red-600"
                  >
                    {t('cancelBooking')}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}