import { useTranslation } from 'react-i18next';

const box =
  'h-14 w-full rounded-xl border-2 border-green-700 bg-white px-3 text-xl';

export const dobToIso = ({ d, m, y }) =>
  d && m && y.length === 4
    ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    : '';

export default function DobInput({ value, onChange }) {
  const { t } = useTranslation();
  const months = t('months', { returnObjects: true });
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value });

  return (
    <div>
      <label className="mb-1 block font-semibold">📅 {t('dob')}</label>
      <div className="grid grid-cols-3 gap-2">
        <select className={box} value={value.d} onChange={set('d')}>
          <option value="">{t('day')}</option>
          {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>

        <select className={box} value={value.m} onChange={set('m')}>
          <option value="">{t('month')}</option>
          {months.map((name, i) => (
            <option key={i} value={i + 1}>{name}</option>
          ))}
        </select>

        <input
          className={box}
          inputMode="numeric"
          maxLength={4}
          placeholder={t('year')}
          value={value.y}
          onChange={(e) => onChange({ ...value, y: e.target.value.replace(/\D/g, '') })}
        />
      </div>
    </div>
  );
}