// Spoken-language list for "What language do you prefer?" (policyholders) and
// "What languages can you serve clients in?" (agents). Both sides use the same names,
// so matching lines up exactly. `native` is shown next to the English name.
import { NO_LANGUAGE_PREFERENCE } from '../../supabase/functions/_shared/matching';
import { LANGUAGE_ES } from '../i18n/strings';

export { NO_LANGUAGE_PREFERENCE };
export const OTHER_LANGUAGE = 'Other (type it in)';

export const LANGUAGES: { name: string; native?: string }[] = [
  { name: 'English' },
  { name: 'Spanish', native: 'Español' },
  { name: 'Portuguese', native: 'Português' },
  { name: 'Chinese (Mandarin)', native: '中文 普通话' },
  { name: 'Chinese (Cantonese)', native: '中文 廣東話' },
  { name: 'Korean', native: '한국어' },
  { name: 'Hindi', native: 'हिन्दी' },
  { name: 'Gujarati', native: 'ગુજરાતી' },
  { name: 'Urdu', native: 'اردو' },
  { name: 'Bengali', native: 'বাংলা' },
  { name: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { name: 'Arabic', native: 'العربية' },
  { name: 'Haitian Creole', native: 'Kreyòl ayisyen' },
  { name: 'French', native: 'Français' },
  { name: 'Italian', native: 'Italiano' },
  { name: 'Polish', native: 'Polski' },
  { name: 'Russian', native: 'Русский' },
  { name: 'Ukrainian', native: 'Українська' },
  { name: 'Tagalog', native: 'Tagalog' },
  { name: 'Vietnamese', native: 'Tiếng Việt' },
  { name: 'Hebrew', native: 'עברית' },
  { name: 'Yiddish', native: 'ייִדיש' },
  { name: 'Greek', native: 'Ελληνικά' },
  { name: 'German', native: 'Deutsch' },
  { name: 'Japanese', native: '日本語' },
  { name: 'Albanian', native: 'Shqip' },
  { name: 'Turkish', native: 'Türkçe' },
  { name: 'American Sign Language (ASL)' },
];

/** Shown text for a language option, e.g. "Spanish · Español". */
export const languageLabel = (name: string) => {
  const l = LANGUAGES.find((x) => x.name === name);
  return l?.native && l.native !== l.name ? `${l.name} · ${l.native}` : name;
};

/** Label for a language option in either app language, e.g. "Spanish · Español" or "Coreano · 한국어". */
export function languageOptionLabel(name: string, lang: 'en' | 'es') {
  if (name === NO_LANGUAGE_PREFERENCE) return lang === 'es' ? 'Sin preferencia' : 'No preference';
  if (name === OTHER_LANGUAGE) return lang === 'es' ? 'Otro (escríbelo)' : OTHER_LANGUAGE;
  if (lang === 'en') return languageLabel(name);
  const l = LANGUAGES.find((x) => x.name === name);
  const es = LANGUAGE_ES[name] ?? name;
  return l?.native && l.native !== es ? `${es} · ${l.native}` : es;
}
