import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const LANGS = [
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'en', label: 'English' },
];

export default function LanguagePicker() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  const pick = (code) => {
    localStorage.setItem('lang', code);
    i18n.changeLanguage(code);
    navigate('/login');
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-6">
      <div className="text-center text-6xl">🌾</div>
      <h1 className="text-center text-2xl font-bold text-green-800">{t('appName')}</h1>
      <p className="text-center text-xl">{t('chooseLanguage')}</p>

      {LANGS.map((l) => (
        <button
          key={l.code}
          onClick={() => pick(l.code)}
          className="h-16 rounded-2xl bg-green-700 text-2xl font-bold text-white active:bg-green-900"
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}