import { Pressable, StyleSheet, View } from 'react-native';
import { Body, tap } from '../components/ui';
import { useAuth } from '../lib/auth';
import { timeAgo } from '../lib/hooks';
import { usePrefs } from '../lib/prefs';
import { colors, fonts, radius } from '../lib/theme';
import { optionLabel, translate, type Lang, type StringKey } from './strings';

export type { Lang, StringKey };

/**
 * Text in the right language. The policyholder side follows the chosen language;
 * agent and admin screens stay in English for now.
 */
export function useI18n() {
  const { lang: chosen, setLang } = usePrefs();
  const { user } = useAuth();
  const lang: Lang = user && user.role !== 'policyholder' ? 'en' : chosen;
  return {
    lang,
    setLang,
    t: (key: StringKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    /** Shown label for a stored quiz answer (answers are always saved in English). */
    opt: (value: string) => optionLabel(lang, value),
    /** "3h ago" / "hace 3 h" */
    ago: (iso?: string) => {
      if (!iso) return '';
      const sec = (Date.now() - new Date(iso).getTime()) / 1000;
      if (lang === 'es') {
        if (sec < 60) return 'justo ahora';
        if (sec < 3600) return `hace ${Math.floor(sec / 60)} min`;
        if (sec < 86400) return `hace ${Math.floor(sec / 3600)} h`;
        return `hace ${Math.floor(sec / 86400)} d`;
      }
      return timeAgo(iso);
    },
  };
}

/** English | Español switch. */
export function LanguageSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = usePrefs();
  return (
    <View style={[st.wrap, compact && { alignSelf: 'flex-end' }]} accessibilityRole="radiogroup" accessibilityLabel="Language / Idioma">
      {(['en', 'es'] as Lang[]).map((l) => (
        <Pressable key={l} accessibilityRole="radio" accessibilityState={{ checked: lang === l }}
          onPress={() => { tap(); setLang(l); }} style={[st.opt, lang === l && st.optOn]}>
          <Body style={[st.text, lang === l && { color: colors.white }]}>{l === 'en' ? 'English' : 'Español'}</Body>
        </Pressable>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: colors.cream, borderRadius: radius.pill, padding: 3, alignSelf: 'flex-start' },
  opt: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  optOn: { backgroundColor: colors.ink },
  text: { fontFamily: fonts.semibold, fontSize: 13 },
});
