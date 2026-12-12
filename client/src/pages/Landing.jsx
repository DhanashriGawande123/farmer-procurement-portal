import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/axios';
import { cropEmoji, cropName, formatDate } from '../utils/helpers';

const HELPLINE = '1800-000-0000'; // TODO: replace with your real helpline number

const LANGS = [
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'en', label: 'EN' },
];

const JOURNEY = ['booked', 'arrived', 'quality_checked', 'weighed', 'payment_initiated', 'paid'];
const JOURNEY_ICONS = ['📝', '🚚', '🔍', '⚖️', '💳', '✅'];

const list = (v) => (Array.isArray(v) ? v : []);

function Section({ title, children, tint }) {
  return (
    <section className={`px-5 py-12 ${tint ? 'bg-green-50' : 'bg-white'}`}>
      <div className="mx-auto max-w-5xl">
        <h2 className="mb-8 text-center text-3xl font-extrabold text-green-900">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export default function Landing() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;

  const [crops, setCrops] = useState([]);
  const [schedules, setSchedules] = useState([]);

  useEffect(() => {
    api.get('/crops').then(({ data }) => setCrops(data.items.filter((c) => c.active !== false))).catch(() => {});
    api
      .get('/schedules?upcoming=1')
      .then(({ data }) => setSchedules(data.items.filter((s) => s.center && s.crop)))
      .catch(() => {});
  }, []);

  const changeLang = (code) => {
    localStorage.setItem('lang', code);
    i18n.changeLanguage(code);
  };

  const L = (key, opts) => t(`landing.${key}`, opts);
  const arr = (key) => list(t(`landing.${key}`, { returnObjects: true }));

  return (
    <div className="min-h-screen bg-white text-gray-800">
      {/* Top bar */}
      <header className="sticky top-0 z-10 bg-green-800 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <div className="text-lg font-extrabold">🌾 {t('appName')}</div>
          <div className="flex items-center gap-1">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => changeLang(l.code)}
                className={`rounded-lg px-2 py-1 text-sm font-semibold ${
                  lang === l.code ? 'bg-white text-green-800' : 'bg-green-700 text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-green-700 to-green-600 px-5 pb-16 pt-12 text-center text-white">
        <div className="pointer-events-none absolute -left-6 top-6 text-7xl opacity-20">🌾</div>
        <div className="pointer-events-none absolute -right-4 bottom-4 text-8xl opacity-20">🚜</div>

        <div className="relative mx-auto max-w-2xl">
          <div className="text-6xl">🌾</div>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight sm:text-5xl">{L('heroTitle')}</h1>
          <p className="mt-4 text-lg text-green-50">{L('heroSub')}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link
              to="/register"
              className="flex h-14 items-center justify-center rounded-2xl bg-yellow-400 px-8 text-xl font-extrabold text-green-900 shadow-lg active:bg-yellow-500"
            >
              {t('register')}
            </Link>
            <Link
              to="/login"
              className="flex h-14 items-center justify-center rounded-2xl border-2 border-white px-8 text-xl font-bold text-white active:bg-green-800"
            >
              {t('login')}
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {arr('chips').map((c) => (
              <span key={c} className="rounded-full bg-green-900/40 px-4 py-2 text-sm font-semibold">
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Problems we solve */}
      <Section title={L('problemsTitle')}>
        <div className="grid gap-5 md:grid-cols-3">
          {arr('problems').map((p) => (
            <div key={p.title} className="rounded-3xl bg-green-50 p-6 text-center shadow-sm">
              <div className="text-5xl">{p.icon}</div>
              <h3 className="mt-3 text-xl font-bold text-green-900">{p.title}</h3>
              <p className="mt-2 text-gray-700">{p.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* How it works */}
      <Section title={L('howTitle')} tint>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {arr('howSteps').map((s, i) => (
            <div key={s.title} className="relative rounded-3xl bg-white p-6 shadow">
              <div className="absolute -top-4 left-6 flex h-10 w-10 items-center justify-center rounded-full bg-green-700 text-xl font-extrabold text-white">
                {i + 1}
              </div>
              <h3 className="mt-4 text-xl font-bold text-green-900">{s.title}</h3>
              <p className="mt-2 text-gray-700">{s.text}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* MSP rates (live from the admin's data) */}
      <Section title={L('mspTitle')}>
        {crops.length === 0 ? (
          <p className="text-center text-lg text-gray-600">{L('noRates')}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {crops.map((c) => (
                <div key={c._id} className="rounded-3xl bg-green-50 p-5 text-center shadow-sm">
                  <div className="text-5xl">{cropEmoji(c.name)}</div>
                  <p className="mt-2 text-xl font-bold">{cropName(c, lang)}</p>
                  <p className="mt-1 text-3xl font-extrabold text-green-700">₹{c.msp}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-sm text-gray-600">{L('mspNote')}</p>
          </>
        )}
      </Section>

      {/* Upcoming schedules (live) */}
      <Section title={L('schedTitle')} tint>
        {schedules.length === 0 ? (
          <p className="text-center text-lg text-gray-600">{L('noSched')}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {schedules.slice(0, 6).map((s) => (
              <div key={s._id} className="rounded-3xl bg-white p-5 shadow">
                <p className="text-2xl font-bold">
                  {cropEmoji(s.crop.name)} {cropName(s.crop, lang)}
                </p>
                <p className="mt-1 text-lg">🏢 {s.center.name}</p>
                <p className="text-gray-700">
                  📅 {formatDate(s.startDate, lang)} – {formatDate(s.endDate, lang)}
                </p>
                <p className="text-gray-700">👥 {L('perDay', { count: s.dailyCapacity })}</p>
                {s.note && <p className="mt-2 rounded-lg bg-yellow-50 p-2 text-sm">{s.note}</p>}
              </div>
            ))}
          </div>
        )}
        <div className="mt-8 text-center">
          <Link
            to="/book"
            className="inline-flex h-14 items-center justify-center rounded-2xl bg-green-700 px-8 text-xl font-bold text-white active:bg-green-900"
          >
            🌾 {t('bookSlot')}
          </Link>
        </div>
      </Section>

      {/* Crop journey */}
      <Section title={L('journeyTitle')}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {JOURNEY.map((s, i) => (
            <div key={s} className="rounded-3xl bg-green-50 p-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-700 text-2xl">
                {JOURNEY_ICONS[i]}
              </div>
              <p className="mt-2 font-bold text-green-900">{t(`status.${s}`)}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* What to bring */}
      <Section title={L('bringTitle')} tint>
        <div className="mx-auto max-w-xl rounded-3xl bg-white p-6 shadow">
          <ul className="space-y-3 text-lg">
            {arr('bringItems').map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1 text-green-700">✔</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-yellow-50 p-3 text-sm text-gray-700">{L('bringNote')}</p>
        </div>
      </Section>

      {/* FAQ */}
      <Section title={L('faqTitle')}>
        <div className="mx-auto max-w-2xl space-y-3">
          {arr('faq').map((f) => (
            <details key={f.q} className="group rounded-2xl bg-green-50 p-4">
              <summary className="cursor-pointer text-lg font-bold text-green-900">{f.q}</summary>
              <p className="mt-2 text-gray-700">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* Help + final call to action */}
      <section className="bg-green-800 px-5 py-12 text-center text-white">
        <div className="mx-auto max-w-xl">
          <h2 className="text-3xl font-extrabold">📞 {L('helpTitle')}</h2>
          <p className="mt-3 text-lg text-green-100">{L('helpText')}</p>
          <a
            href={`tel:${HELPLINE.replace(/[^0-9+]/g, '')}`}
            className="mt-5 inline-block rounded-2xl bg-white px-8 py-4 text-2xl font-extrabold text-green-800"
          >
            {L('helpline')}: {HELPLINE}
          </a>

          <div className="mt-10">
            <Link
              to="/register"
              className="inline-flex h-14 items-center justify-center rounded-2xl bg-yellow-400 px-8 text-xl font-extrabold text-green-900"
            >
              {L('startNow')}
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-green-900 px-5 py-6 text-center text-sm text-green-100">
        <p>🌾 {t('appName')}</p>
        <Link to="/staff-login" className="mt-2 inline-block underline">
          {t('staffLogin')}
        </Link>
      </footer>
    </div>
  );
}