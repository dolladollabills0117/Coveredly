import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Lang } from '../i18n/strings';

/** Per-device display preferences: polka dots on/off and app language. */
interface Prefs { dots: boolean; setDots: (v: boolean) => void; lang: Lang; setLang: (l: Lang) => void }
const Ctx = createContext<Prefs>({ dots: true, setDots: () => {}, lang: 'en', setLang: () => {} });
const DOTS_KEY = 'coveredly-prefs-dots';
const LANG_KEY = 'coveredly-prefs-lang';

/** Start in Spanish when the phone itself is set to Spanish. */
function deviceLang(): Lang {
  try {
    const locale = Intl.DateTimeFormat().resolvedOptions().locale ?? '';
    return locale.toLowerCase().startsWith('es') ? 'es' : 'en';
  } catch {
    return 'en';
  }
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [dots, setDotsState] = useState(true);
  const [lang, setLangState] = useState<Lang>(deviceLang);
  useEffect(() => {
    AsyncStorage.getItem(DOTS_KEY).then((v) => { if (v !== null) setDotsState(v === '1'); }).catch(() => {});
    AsyncStorage.getItem(LANG_KEY).then((v) => { if (v === 'en' || v === 'es') setLangState(v); }).catch(() => {});
  }, []);
  const setDots = (v: boolean) => { setDotsState(v); AsyncStorage.setItem(DOTS_KEY, v ? '1' : '0').catch(() => {}); };
  const setLang = (l: Lang) => { setLangState(l); AsyncStorage.setItem(LANG_KEY, l).catch(() => {}); };
  return <Ctx.Provider value={{ dots, setDots, lang, setLang }}>{children}</Ctx.Provider>;
}
export const usePrefs = () => useContext(Ctx);
