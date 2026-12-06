import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LanguageSwitch, useI18n, type Lang } from '../i18n';
import { colors, fonts, radius, space } from '../lib/theme';
import { PolkaDots } from './PolkaDots';
import { Sheet } from './Sheet';
import { Body, Button, Eyebrow, Field, H1, Small, tap } from './ui';

/** Text shown for one language (falls back to the English title/hint/labels). */
type Localized = { title?: string; hint?: string; fields?: Record<string, { label?: string; placeholder?: string }> };
type Base = {
  id: string; title: string; hint?: string; optional?: boolean;
  es?: Localized;
  /** Custom label for an option (default: translated quiz answer). */
  labelFor?: (option: string, lang: Lang) => string;
};
export type Question =
  | (Base & {
      type: 'single' | 'multi' | 'dropdown';
      /** dropdown: allow several picks */
      multiple?: boolean;
      options?: string[];
      /** Options that depend on earlier answers (e.g. counties for the chosen state). */
      optionsFrom?: (a: Answers) => string[];
      otherLabel?: string;
    })
  | (Base & { type: 'text'; fields: { id: string; label: string; placeholder?: string; optional?: boolean; keyboard?: 'phone-pad' | 'number-pad' | 'default' }[] });

export type Answers = Record<string, string | string[]>;

export function Quiz({ eyebrow, questions, onDone, gate, showLanguageSwitch = false }: {
  eyebrow: string;
  questions: Question[];
  onDone: (a: Answers) => Promise<void>;
  /** Return a message to stop the quiz on this step (e.g. "not in your state yet"). */
  gate?: (qid: string, a: Answers) => { title: string; body: string } | null;
  showLanguageSwitch?: boolean;
}) {
  const { t, lang, opt } = useI18n();
  const [i, setI] = useState(0);
  const [a, setA] = useState<Answers>({});
  const [other, setOther] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [stopped, setStopped] = useState<{ title: string; body: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [fade] = useState(() => new Animated.Value(1));
  const q = questions[i];
  const loc = lang === 'es' ? q.es : undefined;
  const label = (o: string) => (q.labelFor ? q.labelFor(o, lang) : opt(o));
  const optionsOf = (qq: Question, ans: Answers) => (qq.type === 'text' ? [] : qq.optionsFrom ? qq.optionsFrom(ans) : qq.options ?? []);
  const isMulti = (qq: Question) => qq.type === 'multi' || (qq.type === 'dropdown' && !!qq.multiple);

  const valid = (() => {
    if (q.type === 'text') return q.fields.every((f) => f.optional || String(a[f.id] ?? '').trim().length > 0);
    if (q.optional) return true;
    const v = a[q.id];
    const opts = optionsOf(q, a);
    if (isMulti(q)) return Array.isArray(v) && v.length > 0 && (!v.includes(q.otherLabel ?? '§') || !!other[q.id]?.trim());
    return typeof v === 'string' && opts.includes(v) && (v !== q.otherLabel || !!other[q.id]?.trim());
  })();

  const animateTo = (n: number) => {
    Animated.timing(fade, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
      setI(n);
      Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    });
  };

  const finalAnswers = (): Answers => {
    const out: Answers = { ...a };
    questions.forEach((qq) => {
      if (qq.type === 'text') return;
      const v = out[qq.id];
      // Drop picks that no longer apply (e.g. counties from a state they un-selected).
      if (qq.optionsFrom && Array.isArray(v)) out[qq.id] = v.filter((x) => optionsOf(qq, out).includes(x));
      if (!qq.otherLabel) return;
      const typed = other[qq.id]?.trim();
      const w = out[qq.id];
      if (Array.isArray(w)) out[qq.id] = w.map((x) => (x === qq.otherLabel ? typed ?? '' : x)).filter(Boolean);
      else if (w === qq.otherLabel) out[qq.id] = typed ?? '';
    });
    return out;
  };

  const next = async () => {
    const g = gate?.(q.id, a);
    if (g) return setStopped(g);
    if (i < questions.length - 1) return animateTo(i + 1);
    setBusy(true);
    try { await onDone(finalAnswers()); } finally { setBusy(false); }
  };

  const pick = (o: string) => {
    tap();
    if (isMulti(q)) {
      const cur = (a[q.id] as string[]) ?? [];
      setA({ ...a, [q.id]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o] });
    } else {
      setA({ ...a, [q.id]: o });
      if (q.type === 'dropdown') { setPickerOpen(false); setSearch(''); }
    }
  };

  if (stopped) {
    return (
      <SafeAreaView style={st.wrap}>
        <PolkaDots />
        <View style={{ flex: 1, justifyContent: 'center', padding: space(6), gap: space(4) }}>
          <H1>{stopped.title}</H1>
          <Body style={{ color: colors.inkSoft }}>{stopped.body}</Body>
          <Button title={t('quiz.goBack')} variant="outline" onPress={() => setStopped(null)} />
        </View>
      </SafeAreaView>
    );
  }

  const opts = optionsOf(q, a);
  const value = a[q.id];
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  const showOther = q.type !== 'text' && !!q.otherLabel && selected.includes(q.otherLabel);
  const term = search.trim().toLowerCase();
  const filtered = opts.filter((o) => !term || label(o).toLowerCase().includes(term) || o.toLowerCase().includes(term));

  return (
    <SafeAreaView style={st.wrap}>
      <PolkaDots />
      <View style={st.top}>
        <Pressable onPress={() => i > 0 && animateTo(i - 1)} hitSlop={12} style={{ opacity: i > 0 ? 1 : 0 }}>
          <Ionicons name="chevron-back" size={26} color={colors.ink} />
        </Pressable>
        <View style={st.track}><View style={[st.fill, { width: `${((i + 1) / questions.length) * 100}%` }]} /></View>
        <Small>{i + 1}/{questions.length}</Small>
      </View>
      <Animated.View style={{ flex: 1, opacity: fade }}>
        <ScrollView contentContainerStyle={{ padding: space(6), paddingTop: space(4) }} keyboardShouldPersistTaps="handled">
          {showLanguageSwitch && <View style={{ marginBottom: space(4) }}><LanguageSwitch /></View>}
          <Eyebrow>{eyebrow}</Eyebrow>
          <H1 style={{ marginTop: 8, marginBottom: (loc?.hint ?? q.hint) ? 8 : 24 }}>{loc?.title ?? q.title}</H1>
          {!!(loc?.hint ?? q.hint) && <Body style={{ color: colors.inkSoft, marginBottom: 24 }}>{loc?.hint ?? q.hint}</Body>}

          {q.type === 'text' && q.fields.map((f) => (
            <Field key={f.id} label={(loc?.fields?.[f.id]?.label ?? f.label) + (f.optional ? ` ${t('common.optional')}` : '')}
              placeholder={loc?.fields?.[f.id]?.placeholder ?? f.placeholder} keyboardType={f.keyboard}
              value={String(a[f.id] ?? '')} onChangeText={(x) => setA({ ...a, [f.id]: x })} />
          ))}

          {(q.type === 'single' || q.type === 'multi') && (
            <View style={{ gap: 10 }}>
              {opts.map((o, idx) => {
                const on = selected.includes(o);
                return (
                  <Pressable key={o} onPress={() => pick(o)} style={[st.opt, on && st.optOn]}>
                    <View style={[st.badge, on && st.badgeOn]}>
                      {q.type === 'multi'
                        ? <Ionicons name={on ? 'checkmark' : 'add'} size={16} color={on ? colors.white : colors.inkSoft} />
                        : <Body style={[st.badgeText, on && { color: colors.white }]}>{String.fromCharCode(65 + idx)}</Body>}
                    </View>
                    <Body style={{ flex: 1, fontFamily: on ? fonts.semibold : fonts.medium }}>{label(o)}</Body>
                  </Pressable>
                );
              })}
            </View>
          )}

          {q.type === 'dropdown' && (
            <>
              <Pressable accessibilityRole="button" onPress={() => { tap(); setPickerOpen(true); }} style={[st.dropdown, selected.length > 0 && st.optOn]}>
                <Body style={{ flex: 1, fontFamily: selected.length ? fonts.semibold : fonts.body, color: selected.length ? colors.ink : '#A8998B' }} numberOfLines={3}>
                  {selected.length ? selected.map(label).join(', ') : t('quiz.choose')}
                </Body>
                <Ionicons name="chevron-down" size={20} color={colors.inkSoft} />
              </Pressable>
              <Sheet visible={pickerOpen} onClose={() => { setPickerOpen(false); setSearch(''); }} title={loc?.title ?? q.title}>
                <View style={st.searchBox}>
                  <Ionicons name="search" size={18} color={colors.inkSoft} />
                  <TextInput value={search} onChangeText={setSearch} placeholder={t('quiz.search')} placeholderTextColor="#A8998B"
                    style={st.searchInput} autoCorrect={false} />
                </View>
                <View style={{ gap: 6, marginTop: space(3) }}>
                  {filtered.map((o) => {
                    const on = selected.includes(o);
                    return (
                      <Pressable key={o} onPress={() => pick(o)} style={[st.row, on && { backgroundColor: colors.orangeSoft }]}>
                        <Body style={{ flex: 1, fontFamily: on ? fonts.semibold : fonts.body }}>{label(o)}</Body>
                        {on && <Ionicons name="checkmark" size={20} color={colors.orange} />}
                      </Pressable>
                    );
                  })}
                  {filtered.length === 0 && <Small style={{ textAlign: 'center', marginTop: space(4) }}>{t('quiz.noResults')}</Small>}
                </View>
                {isMulti(q) && (
                  <Button title={t('quiz.done')} style={{ marginTop: space(4) }} onPress={() => { setPickerOpen(false); setSearch(''); }} />
                )}
              </Sheet>
            </>
          )}

          {showOther && (
            <TextInput autoFocus placeholder={t('quiz.typeIt')} placeholderTextColor="#A8998B" style={[st.otherInput, { marginTop: 10 }]}
              value={other[q.id] ?? ''} onChangeText={(x) => setOther({ ...other, [q.id]: x })} />
          )}
        </ScrollView>
      </Animated.View>
      <View style={{ padding: space(6), paddingTop: 0 }}>
        <Button title={i === questions.length - 1 ? t('quiz.finish') : t('quiz.next')} icon={i === questions.length - 1 ? 'sparkles' : 'arrow-forward'}
          disabled={!valid} loading={busy} onPress={next} />
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.peach },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: space(5), paddingTop: space(2) },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.peachDeep, overflow: 'hidden' },
  fill: { height: 6, backgroundColor: colors.orange, borderRadius: 3 },
  opt: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.white, borderRadius: radius.md, padding: 16, borderWidth: 1.5, borderColor: 'transparent' },
  optOn: { borderColor: colors.orange, backgroundColor: colors.cream },
  badge: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  badgeOn: { backgroundColor: colors.orange },
  badgeText: { fontFamily: fonts.bold, fontSize: 13, color: colors.inkSoft },
  otherInput: { backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.orange, padding: 16, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  dropdown: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: radius.md, padding: 16, borderWidth: 1.5, borderColor: colors.line },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: 14, borderWidth: 1.5, borderColor: colors.line },
  searchInput: { flex: 1, paddingVertical: 12, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 12, borderRadius: radius.sm },
});
