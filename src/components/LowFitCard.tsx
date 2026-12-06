import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GOOD_MATCH_THRESHOLD } from '../../supabase/functions/_shared/matching';
import { useI18n } from '../i18n';
import { api } from '../lib/backend';
import { colors, fonts, space } from '../lib/theme';
import type { Match } from '../lib/types';
import { Body, Button, Card, Eyebrow, H2, Row, Small } from './ui';

const LEVEL = {
  great: { icon: 'checkmark-circle', color: colors.green, key: 'fit.great' },
  partial: { icon: 'ellipse-outline', color: colors.orange, key: 'fit.partial' },
  miss: { icon: 'close-circle', color: colors.red, key: 'fit.miss' },
} as const;

/**
 * Shown when the best available agent is under 80%. The policyholder chooses to
 * match now anyway, or wait in the queue for an 80%+ match (and re-check any time).
 */
export function LowFitCard({ match }: { match: Match }) {
  const { t, opt } = useI18n();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const hasAgent = match.score >= 0;
  const pct = Math.round(match.score);
  const waiting = match.status === 'waiting';
  const T = GOOD_MATCH_THRESHOLD;

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key); setNote('');
    try { await fn(); } catch (e: any) { setNote(e.message); } finally { setBusy(null); }
  };

  return (
    <Card>
      <Eyebrow>{waiting ? t('lowfit.eyebrowWaiting') : t('lowfit.eyebrow')}</Eyebrow>
      {hasAgent ? (
        <Row style={{ marginTop: space(3), alignItems: 'center' }} gap={4}>
          <View style={st.ring}>
            <Body style={st.pct}>{pct}%</Body>
            <Small style={{ fontSize: 11 }}>{t('lowfit.fit')}</Small>
          </View>
          <View style={{ flex: 1 }}>
            <H2 style={{ fontSize: 21, lineHeight: 27 }}>
              {waiting ? t('lowfit.waitingTitle', { t: T }) : t('lowfit.title', { pct })}
            </H2>
          </View>
        </Row>
      ) : (
        <H2 style={{ fontSize: 21, lineHeight: 27, marginTop: space(3) }}>{t('lowfit.noneTitle')}</H2>
      )}
      <Body style={{ color: colors.inkSoft, marginTop: space(3) }}>
        {!hasAgent ? t('lowfit.noneBody') : waiting ? t('lowfit.waitingBody', { pct, t: T }) : t('lowfit.body', { t: T })}
      </Body>

      {!!match.fit?.length && (
        <View style={{ marginTop: space(4), gap: 8 }}>
          {match.fit.map((f) => {
            const l = LEVEL[f.level];
            return (
              <Row key={f.label} gap={2}>
                <Ionicons name={l.icon} size={18} color={l.color} />
                <Body style={{ flex: 1 }}>{opt(f.label)}</Body>
                <Small style={{ color: l.color, fontFamily: fonts.semibold }}>{t(l.key)}</Small>
              </Row>
            );
          })}
        </View>
      )}

      <View style={{ marginTop: space(5), gap: 10 }}>
        {hasAgent && (
          <Button title={t('lowfit.matchNow', { pct })} icon="flash" loading={busy === 'accept'}
            onPress={() => run('accept', () => api.acceptLowFit(match.id))} />
        )}
        {!waiting && hasAgent && (
          <Button title={t('lowfit.wait', { t: T })} variant="outline" icon="time-outline" loading={busy === 'wait'}
            onPress={() => run('wait', () => api.waitForBetter(match.id))} />
        )}
        {waiting && (
          <Button title={t('lowfit.recheck')} variant="outline" icon="refresh" loading={busy === 'recheck'}
            onPress={() => run('recheck', async () => {
              const s = await api.recheckMatch(match.id);
              setNote(s >= T ? '' : s < 0 ? t('lowfit.stillNone') : t('lowfit.still', { pct: Math.round(s) }));
            })} />
        )}
      </View>
      {!!note && <Small style={{ marginTop: space(3), textAlign: 'center' }}>{note}</Small>}
    </Card>
  );
}

const st = StyleSheet.create({
  ring: { width: 76, height: 76, borderRadius: 38, borderWidth: 5, borderColor: colors.orange, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  pct: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26 },
});
