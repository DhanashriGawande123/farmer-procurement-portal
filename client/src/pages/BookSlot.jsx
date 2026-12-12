import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { cropEmoji, cropName, formatDate } from '../utils/helpers';

const input = 'h-14 w-full rounded-xl border-2 border-green-700 bg-white px-3 text-xl';
const bigBtn =
  'w-full rounded-2xl bg-white p-4 text-left shadow active:bg-green-50 disabled:opacity-50';

export default function BookSlot() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();

  // crop -> center -> date -> confirm -> done
  const [step, setStep] = useState('crop');
  const [loading, setLoading] = useState(true);
  const [datesLoading, setDatesLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [crops, setCrops] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [crop, setCrop] = useState(null);
  const [schedule, setSchedule] = useState(null);
  const [dates, setDates] = useState([]);
  const [date, setDate] = useState('');
  const [quantity, setQuantity] = useState('');
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [c, s] = await Promise.all([api.get('/crops'), api.get('/schedules?upcoming=1')]);
        const sch = s.data.items.filter((x) => x.center && x.crop && x.center.active !== false);
        const cropIds = new Set(sch.map((x) => x.crop._id));
        setSchedules(sch);
        setCrops(c.data.items.filter((x) => x.active !== false && cropIds.has(x._id)));
      } catch {
        setError(t('somethingWrong'));
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cropSchedules = crop ? schedules.filter((s) => s.crop._id === crop._id) : [];

  const pickSchedule = async (s) => {
    setSchedule(s);
    setDate('');
    setDates([]);
    setError('');
    setStep('date');
    setDatesLoading(true);
    try {
      const { data } = await api.get('/bookings/availability', { params: { schedule: s._id } });
      setDates(data.dates);
    } catch {
      setError(t('somethingWrong'));
    } finally {
      setDatesLoading(false);
    }
  };

  const pickCrop = (c) => {
    setCrop(c);
    setError('');
    const list = schedules.filter((s) => s.crop._id === c._id);
    if (list.length === 1) pickSchedule(list[0]);
    else setStep('center');
  };

  const pickDate = (d) => {
    setDate(d);
    setError('');
    setStep('confirm');
  };

  const goBack = () => {
    setError('');
    if (step === 'confirm') setStep('date');
    else if (step === 'date') setStep(cropSchedules.length > 1 ? 'center' : 'crop');
    else if (step === 'center') setStep('crop');
    else navigate('/');
  };

  const confirm = async () => {
    if (!(Number(quantity) > 0)) return setError(t('fillAll'));
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/bookings', {
        schedule: schedule._id,
        slotDate: date,
        quantity: Number(quantity),
      });
      setBooking(data.booking);
      setStep('done');
    } catch (err) {
      setError(err.response?.data?.message || t('somethingWrong'));
    } finally {
      setBusy(false);
    }
  };

  const Title = ({ children }) => (
    <h1 className="mb-5 text-2xl font-bold text-green-800">{children}</h1>
  );

  const ErrorBox = () =>
    error ? <p className="mb-4 rounded-lg bg-red-100 p-3 font-semibold text-red-700">{error}</p> : null;

  if (loading) {
    return <div className="p-6 text-center text-xl">{t('loading')}</div>;
  }

  // ---------- Done: show the token ----------
  if (step === 'done' && booking) {
    return (
      <div className="mx-auto min-h-screen max-w-md p-6 text-center">
        <div className="mt-8 text-6xl">🎉</div>
        <h1 className="mt-2 text-2xl font-bold text-green-800">{t('bookedSuccess')}</h1>

        <div className="mt-6 rounded-3xl bg-white p-6 shadow">
          <p className="text-lg text-gray-600">{t('yourToken')}</p>
          <p className="text-8xl font-extrabold text-green-700">{booking.tokenNumber}</p>
          <div className="mt-4 space-y-1 text-left text-lg">
            <p>{cropEmoji(booking.crop?.name)} {cropName(booking.crop, lang)}</p>
            <p>🏢 {booking.center?.name}</p>
            <p>📅 {formatDate(booking.slotDate, lang)}</p>
            <p>⚖️ {booking.quantity} {t('quintalShort')}</p>
          </div>
        </div>

        <p className="mt-4 text-lg">{t('bringToken')}</p>

        <Link
          to="/bookings"
          className="mt-6 flex h-16 items-center justify-center rounded-2xl bg-green-700 text-xl font-bold text-white"
        >
          📋 {t('myBookings')}
        </Link>
        <Link to="/" className="mt-3 block text-lg font-semibold text-green-800 underline">
          {t('home')}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-screen max-w-md p-6">
      <button onClick={goBack} className="mb-4 text-lg font-semibold text-green-800">
        ← {t('back')}
      </button>

      <ErrorBox />

      {/* Step 1: crop */}
      {step === 'crop' && (
        <>
          <Title>🌾 {t('chooseCrop')}</Title>
          {crops.length === 0 ? (
            <p className="rounded-xl bg-white p-4 text-lg shadow">{t('noCropSchedules')}</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {crops.map((c) => (
                <button
                  key={c._id}
                  onClick={() => pickCrop(c)}
                  className="rounded-2xl bg-white p-4 text-center shadow active:bg-green-50"
                >
                  <div className="text-6xl">{cropEmoji(c.name)}</div>
                  <div className="mt-2 text-xl font-bold">{cropName(c, lang)}</div>
                  <div className="mt-1 text-sm text-gray-600">
                    {t('msp')}: ₹{c.msp}
                    <br />
                    {t('perQuintal')}
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Step 1b: center (only when the crop is bought at more than one center) */}
      {step === 'center' && (
        <>
          <Title>🏢 {t('chooseCenter')}</Title>
          <div className="flex flex-col gap-3">
            {cropSchedules.map((s) => (
              <button key={s._id} onClick={() => pickSchedule(s)} className={bigBtn}>
                <div className="text-xl font-bold">{s.center.name}</div>
                <div className="text-gray-600">{s.center.district}</div>
                <div className="text-sm text-gray-500">
                  {formatDate(s.startDate, lang)} – {formatDate(s.endDate, lang)}
                </div>
                {s.note && <div className="mt-1 text-sm">{s.note}</div>}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Step 2: date */}
      {step === 'date' && (
        <>
          <Title>📅 {t('chooseDate')}</Title>
          <p className="mb-4 text-lg">
            {cropEmoji(crop.name)} {cropName(crop, lang)} · 🏢 {schedule.center.name}
          </p>
          {schedule.note && (
            <p className="mb-4 rounded-lg bg-yellow-100 p-3">{schedule.note}</p>
          )}

          {datesLoading ? (
            <p className="text-lg">{t('loading')}</p>
          ) : dates.length === 0 ? (
            <p className="rounded-xl bg-white p-4 text-lg shadow">{t('noDates')}</p>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {dates.map((d) => (
                <button
                  key={d.date}
                  disabled={d.remaining === 0}
                  onClick={() => pickDate(d.date)}
                  className="rounded-2xl bg-white p-3 text-center shadow active:bg-green-50 disabled:bg-gray-100 disabled:opacity-60"
                >
                  <div className="text-lg font-bold">{formatDate(d.date, lang)}</div>
                  <div className={d.remaining === 0 ? 'font-semibold text-red-600' : 'text-green-700'}>
                    {d.remaining === 0 ? t('full') : t('slotsLeft', { count: d.remaining })}
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Step 3: confirm */}
      {step === 'confirm' && (
        <>
          <Title>✅ {t('confirmBooking')}</Title>

          <div className="mb-5 space-y-2 rounded-2xl bg-white p-4 text-lg shadow">
            <p>{cropEmoji(crop.name)} {cropName(crop, lang)}</p>
            <p>🏢 {schedule.center.name}</p>
            <p>📅 {formatDate(date, lang)}</p>
          </div>

          <label className="mb-1 block font-semibold">⚖️ {t('quantity')}</label>
          <input
            className={input}
            type="number"
            inputMode="decimal"
            min="0"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />

          <button
            onClick={confirm}
            disabled={busy}
            className="mt-6 h-16 w-full rounded-2xl bg-green-700 text-2xl font-bold text-white disabled:opacity-60"
          >
            {busy ? t('wait') : t('confirmBooking')}
          </button>
        </>
      )}
    </div>
  );
}