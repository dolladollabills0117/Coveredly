import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, View } from 'react-native';
import { languageOptionLabel } from '../config/languages';
import { planById } from '../config/plans';
import { LanguageSwitch, useI18n } from '../i18n';
import { useAuth } from '../lib/auth';
import { api, isDemo } from '../lib/backend';
import { resetDemo } from '../lib/backend/demo';
import { useLive } from '../lib/hooks';
import { usePrefs } from '../lib/prefs';
import { colors, fonts, space } from '../lib/theme';
import { StandingCard } from './StandingCard';
import { Body, Button, Card, Eyebrow, H1, H3, Pill, Row, Screen, Small, Toggle } from './ui';

const HIDDEN = ['fullName', 'userId', 'id', 'email', 'name', 'verified', 'matchedThisMonth', 'monthlyCap', 'license', 'phone', 'plan',
  'planStatus', 'subscribed', 'appLanguage', 'warningAt', 'warningReason', 'removedAt', 'termsAcceptedAt', 'termsVersion'];

const FIELD_LABEL: Record<'en' | 'es', Record<string, string>> = {
  en: { state: 'State', county: 'County', zip: 'ZIP code', coverage: 'Coverage', language: 'Language', contactMethod: 'Contact method',
    explainStyle: 'Explain style', decisionStyle: 'Decision style', timing: 'Timing', mattersMost: 'Matters most', licensedStates: 'Licensed states' },
  es: { state: 'Estado', county: 'Condado', zip: 'Código postal', coverage: 'Cobertura', language: 'Idioma', contactMethod: 'Forma de contacto',
    explainStyle: 'Cómo te explican', decisionStyle: 'Cómo decides', timing: 'Tiempos', mattersMost: 'Lo más importante' },
};

export function ProfileScreen() {
  const { user, signOut } = useAuth();
  const { dots, setDots } = usePrefs();
  const { t, lang, opt } = useI18n();
  const plan = planById(user?.plan?.id);
  const { data: quiz } = useLive(() => api.getMyQuiz());
  const { data: standing } = useLive(() => (user?.role === 'agent' ? api.getMyStanding() : Promise.resolve(null)), [user?.role]);
  const agent = user?.role === 'agent';
  const entries = quiz ? Object.entries(quiz).filter(([k, v]) => !HIDDEN.includes(k) && v && (!Array.isArray(v) || v.length)) : [];
  const label = (k: string) => FIELD_LABEL[lang][k] ?? k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
  const show = (k: string, v: string) => (k === 'language' || k === 'languages' ? languageOptionLabel(v, lang) : opt(v));

  return (
    <Screen>
      <Eyebrow>{agent ? 'Agent profile' : t('profile.eyebrow')}</Eyebrow>
      <H1 style={{ marginTop: 4 }}>{user?.fullName}</H1>
      <Small style={{ marginTop: 4 }}>{user?.email}</Small>
      {agent && quiz && (
        <View style={{ marginTop: space(3) }}>
          <Pill tone={(quiz as any).verified ? 'green' : 'orange'} icon={(quiz as any).verified ? 'checkmark-circle' : 'time-outline'}
            label={(quiz as any).verified ? 'License verified' : 'License verification pending'} />
        </View>
      )}
      {agent && plan && (
        <Card style={{ marginTop: space(6), backgroundColor: colors.ink }}>
          <Small style={{ color: '#BDB3A9' }}>Your plan</Small>
          <H3 style={{ color: colors.white, marginTop: 2 }}>{plan.name} · ${plan.price}/month</H3>
          <Small style={{ color: '#E9DFD6', marginTop: 4 }}>Up to {plan.leads} matched leads a month{plan.id === 'founding' ? ', locked in for life while you meet our Agent Standards' : ''}. To change or cancel, email hello@getcoveredly.com.</Small>
        </Card>
      )}
      {agent && standing && <View style={{ marginTop: space(4) }}><StandingCard standing={standing} /></View>}
      {!agent && (
        <Card style={{ marginTop: space(6) }}>
          <H3>{t('lang.title')}</H3>
          <Small style={{ marginTop: 2, marginBottom: space(3) }}>{t('lang.sub')}</Small>
          <LanguageSwitch />
        </Card>
      )}
      <Card style={{ marginTop: space(4) }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <H3>{t('profile.dots')}</H3>
            <Small>{t('profile.dotsSub')}</Small>
          </View>
          <Toggle value={dots} onValueChange={setDots} />
        </Row>
      </Card>
      <Card style={{ marginTop: space(4) }}>
        <Row style={{ justifyContent: 'space-between', marginBottom: space(2) }}>
          <H3>{t('profile.answers')}</H3>
          <Button small variant="ghost" icon="create-outline" title={t('profile.retake')} onPress={() => router.push(agent ? '/quiz/agent' : '/quiz/policyholder')} />
        </Row>
        {entries.map(([k, v]) => (
          <View key={k} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.line }}>
            <Small>{label(k)}</Small>
            <Body style={{ fontFamily: fonts.medium }}>{Array.isArray(v) ? v.map((x) => show(k, String(x))).join(', ') : show(k, String(v))}</Body>
          </View>
        ))}
      </Card>
      <Card style={{ marginTop: space(4) }}>
        <Row><Ionicons name="lock-closed-outline" size={20} color={colors.orange} />
          <Small style={{ flex: 1 }}>{agent
            ? 'Your NPN is only used to verify your licenses. Your contact info is shared only with policyholders you are matched with.'
            : t('profile.privacyNote')}</Small></Row>
      </Card>
      <Card style={{ marginTop: space(4), paddingVertical: space(2) }}>
        {[
          ...(agent ? [['ribbon-outline', 'Agent Standards', '/standards'], ['reader-outline', 'Agent Terms of Service', '/terms']] : []),
          ['document-text-outline', t('common.privacy'), '/privacy'],
        ].map(([icon, text, href], i) => (
          <Pressable key={href} onPress={() => router.push(href as any)} style={{ paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
            <Row><Ionicons name={icon as any} size={20} color={colors.orange} /><Body style={{ flex: 1, fontFamily: fonts.semibold }}>{text}</Body><Ionicons name="chevron-forward" size={18} color={colors.inkSoft} /></Row>
          </Pressable>
        ))}
      </Card>
      <Button title={t('common.signOut')} variant="outline" style={{ marginTop: space(6) }} onPress={async () => { await signOut(); router.replace('/'); }} />
      <Button title={t('profile.delete')} variant="ghost" style={{ marginTop: 8 }} onPress={async () => {
        const really = Platform.OS === 'web'
          ? window.confirm(t('profile.deleteConfirm'))
          : await new Promise<boolean>((res) => Alert.alert(t('profile.deleteTitle'), t('profile.deleteBody'), [
              { text: t('profile.cancel'), style: 'cancel', onPress: () => res(false) },
              { text: t('profile.deleteBtn'), style: 'destructive', onPress: () => res(true) },
            ]));
        if (!really) return;
        await api.deleteAccount(); await signOut(); router.replace('/');
      }} />
      {isDemo && <Button title={t('profile.reset')} variant="ghost" style={{ marginTop: 8 }} onPress={async () => { await resetDemo(); await signOut(); router.replace('/'); }} />}
    </Screen>
  );
}
