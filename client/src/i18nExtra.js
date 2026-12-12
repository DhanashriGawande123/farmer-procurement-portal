import i18n from './i18n';

const extra = {
  mr: {
    notifications: 'सूचना',
    noNotifications: 'अजून कोणतीही सूचना नाही.',
    aheadOfYou: 'आपल्या पुढे {{count}} शेतकरी आहेत',
    estimatedWait: 'अंदाजे प्रतीक्षा: सुमारे {{minutes}} मिनिटे',
    yourTurnNear: 'आपला नंबर जवळ आला आहे! कृपया तयार रहा.',
    waitNote: 'हा फक्त अंदाज आहे.',
  },
  hi: {
    notifications: 'सूचनाएँ',
    noNotifications: 'अभी कोई सूचना नहीं है।',
    aheadOfYou: 'आपके आगे {{count}} किसान हैं',
    estimatedWait: 'अनुमानित प्रतीक्षा: लगभग {{minutes}} मिनट',
    yourTurnNear: 'आपका नंबर नज़दीक है! कृपया तैयार रहें।',
    waitNote: 'यह सिर्फ़ अनुमान है।',
  },
  en: {
    notifications: 'Notifications',
    noNotifications: 'No notifications yet.',
    aheadOfYou: '{{count}} farmers are ahead of you',
    estimatedWait: 'Estimated wait: about {{minutes}} minutes',
    yourTurnNear: 'Your turn is near! Please be ready.',
    waitNote: 'This is only an estimate.',
  },
};

Object.entries(extra).forEach(([lng, strings]) => {
  i18n.addResourceBundle(lng, 'translation', strings, true, true);
});