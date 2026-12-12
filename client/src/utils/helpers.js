const CROP_EMOJI = {
  soybean: '🫘',
  cotton: '☁️',
  tur: '🟡',
  wheat: '🌾',
  rice: '🍚',
  paddy: '🌾',
  maize: '🌽',
  gram: '🟤',
  jowar: '🌾',
  bajra: '🌾',
  sunflower: '🌻',
  groundnut: '🥜',
};

export const cropEmoji = (name = '') => CROP_EMOJI[name.toLowerCase()] || '🌱';

// Shows the crop name in the farmer's language when available
export const cropName = (crop, lang) =>
  (lang === 'mr' && crop?.nameMr) || (lang === 'hi' && crop?.nameHi) || crop?.name || '-';

const LOCALES = { mr: 'mr-IN', hi: 'hi-IN', en: 'en-IN' };

// Works for 'YYYY-MM-DD' and for ISO strings from the API (dates are stored in UTC)
export const formatDate = (d, lang) =>
  new Date(d).toLocaleDateString(LOCALES[lang] || 'en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

// Reads text aloud using the phone's built-in voice
export const speak = (text, lang) => {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LOCALES[lang] || 'en-IN';
  window.speechSynthesis.speak(u);
};