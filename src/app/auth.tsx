import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Logo } from '../components/Logo';
import { Body, Button, Eyebrow, Field, H1, Screen, Small } from '../components/ui';
import { useI18n } from '../i18n';
import { translate, type StringKey } from '../i18n/strings';
import { homeFor, useAuth } from '../lib/auth';
import { isDemo } from '../lib/backend';
import { colors, space } from '../lib/theme';
import type { Role } from '../lib/types';

export default function Auth() {
  const { role = 'policyholder' } = useLocalSearchParams<{ role: Role }>();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>(isDemo ? 'signin' : 'signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(isDemo ? (role === 'agent' ? 'agent@demo.com' : 'policyholder@demo.com') : '');
  const [password, setPassword] = useState(isDemo ? 'demo' : '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const agent = role === 'agent';
  const { lang } = useI18n();
  // The agent side of the app is in English for now.
  const t = (k: StringKey) => translate(agent ? 'en' : lang, k);

  const go = async () => {
    setErr(''); setBusy(true);
    try {
      const u = mode === 'signin' ? await signIn(email, password) : await signUp(email, password, role, name);
      // An agent who signs in on the policyholder path (or vice versa) still lands on their own side.
      router.replace(homeFor(u));
    } catch (e: any) {
      setErr(e.message);
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <Pressable onPress={() => router.back()} hitSlop={12} style={{ marginBottom: space(6) }}>
          <Ionicons name="chevron-back" size={26} color={colors.ink} />
        </Pressable>
        <Logo size={22} />
        <Eyebrow style={{ marginTop: space(8) }}>{agent ? t('auth.forAgents') : t('auth.forPh')}</Eyebrow>
        <H1 style={{ marginTop: 6 }}>{mode === 'signup' ? (agent ? t('auth.titleAgent') : t('auth.titlePh')) : t('auth.titleBack')}</H1>
        <Body style={{ color: colors.inkSoft, marginTop: 8, marginBottom: space(6) }}>
          {mode === 'signup'
            ? agent ? t('auth.subAgent') : t('auth.subPh')
            : t('auth.subBack')}
        </Body>
        {mode === 'signup' && <Field label={t('auth.name')} value={name} onChangeText={setName} placeholder={t('auth.namePh')} autoComplete="name" />}
        <Field label={t('auth.email')} value={email} onChangeText={setEmail} placeholder="you@email.com" autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Field label={t('auth.password')} value={password} onChangeText={setPassword} placeholder={t('auth.passwordPh')} secureTextEntry autoComplete="password" />
        {!!err && <Small style={{ color: colors.red, marginBottom: space(3) }}>{err}</Small>}
        <Button title={mode === 'signup' ? t('auth.create') : t('auth.signIn')} onPress={go} loading={busy}
          disabled={!email || !password || (mode === 'signup' && !name)} variant={agent ? 'dark' : 'primary'} />
        <View style={{ alignItems: 'center', marginTop: space(5) }}>
          <Pressable onPress={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setErr(''); }}>
            <Body style={{ color: colors.inkSoft }}>
              {mode === 'signin' ? t('auth.newHere') : t('auth.haveAccount')}
              <Body style={{ color: colors.orange, fontWeight: '600' }}>{mode === 'signin' ? t('auth.create') : t('auth.signIn')}</Body>
            </Body>
          </Pressable>
        </View>
        <Small style={{ textAlign: 'center', marginTop: space(8) }}>
          {agent
            ? t('auth.footAgent')
            : t('auth.footPh')}
        </Small>
        <Pressable onPress={() => router.push('/privacy')} style={{ alignItems: 'center', marginTop: space(3) }}>
          <Small style={{ textDecorationLine: 'underline' }}>{t('auth.agree')}</Small>
        </Pressable>
      </Screen>
    </KeyboardAvoidingView>
  );
}
