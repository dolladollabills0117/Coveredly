import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LowFitCard } from '../../components/LowFitCard';
import { MatchCTA } from '../../components/MatchCTA';
import { MilestoneTimeline } from '../../components/Milestones';
import { Sheet } from '../../components/Sheet';
import { Body, Button, Card, Empty, Eyebrow, Field, H1, H3, Pill, Row, Screen, Small, Stars, tap } from '../../components/ui';
import { languageOptionLabel } from '../../config/languages';
import { useI18n } from '../../i18n';
import { api } from '../../lib/backend';
import { colors, fonts, radius, space } from '../../lib/theme';
import { useMyMatch } from '../../lib/useMyMatch';

export default function MyAgent() {
  const { match, loaded } = useMyMatch();
  const { t, lang, opt } = useI18n();
  const [reviewOpen, setReviewOpen] = useState(false);

  if (!loaded) return <Screen><Body>{t('common.loading')}</Body></Screen>;
  if (match && (match.status === 'low_fit' || match.status === 'waiting')) {
    return (
      <Screen>
        <Eyebrow>{t('agent.eyebrow')}</Eyebrow>
        <H1 style={{ marginTop: 4, marginBottom: space(6) }}>{t('agent.almost')}</H1>
        <LowFitCard match={match} />
      </Screen>
    );
  }
  if (!match || match.status === 'pending_approval') {
    return (
      <Screen>
        <Eyebrow>{t('agent.eyebrow')}</Eyebrow>
        <H1 style={{ marginTop: 4, marginBottom: space(6) }}>{match ? t('agent.almost') : t('agent.meet')}</H1>
        <Empty icon={match ? 'hourglass-outline' : 'sparkles-outline'}
          title={match ? t('agent.pickingTitle') : t('agent.noneTitle')}
          body={match ? t('agent.pickingBody') : t('agent.noneBody')}>
          {!match && <View style={{ alignSelf: 'stretch', marginTop: space(2) }}><MatchCTA /></View>}
        </Empty>
      </Screen>
    );
  }
  const a = match.agent!;
  const first = a.fullName.split(' ')[0];
  const canReview = !!match.milestones.sold && !match.milestones.review;

  return (
    <Screen>
      <Eyebrow>{t('agent.eyebrow')}</Eyebrow>
      <Card style={{ marginTop: space(3), alignItems: 'center', paddingVertical: space(7) }}>
        <View style={st.avatar}><Body style={st.avatarText}>{a.fullName.split(' ').map((w) => w[0]).join('')}</Body></View>
        <H1 style={{ marginTop: space(3), fontSize: 28 }}>{a.fullName}</H1>
        <Row gap={2} style={{ marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Pill label={t('agent.licensed')} tone="green" icon="checkmark-circle" />
          {match.status === 'established' && <Pill label={t('home.established')} tone="orange" />}
        </Row>
        <Small style={{ marginTop: space(3), textAlign: 'center' }}>
          {t('agent.speaks', { languages: a.languages.map((l) => languageOptionLabel(l, lang).split(' · ')[0]).join(', '), method: opt(a.contactMethod) })}
        </Small>
        <View style={{ alignSelf: 'stretch', marginTop: space(5) }}><MatchCTA /></View>
      </Card>

      {canReview && (
        <Card style={{ marginTop: space(4), backgroundColor: colors.orange }}>
          <Row>
            <Ionicons name="star" size={28} color={colors.white} />
            <View style={{ flex: 1 }}>
              <H3 style={{ color: colors.white }}>{t('agent.inPlace')}</H3>
              <Small style={{ color: colors.white }}>{t('agent.inPlaceSub', { name: first })}</Small>
            </View>
          </Row>
          <Button title={t('agent.leaveReview')} variant="dark" style={{ marginTop: space(4) }} onPress={() => setReviewOpen(true)} />
        </Card>
      )}

      <Card style={{ marginTop: space(4) }}>
        <H3 style={{ marginBottom: space(4) }}>{t('agent.journey')}</H3>
        <MilestoneTimeline match={match} />
      </Card>

      <ReviewSheet visible={reviewOpen} onClose={() => setReviewOpen(false)} name={first}
        onSave={async (r) => { await api.submitReview(match.id, r); setReviewOpen(false); }} />
    </Screen>
  );
}

function ReviewSheet({ visible, onClose, onSave, name }: {
  visible: boolean; onClose: () => void; name: string; onSave: (r: { ease: number; wouldRecommend: boolean; comment?: string }) => Promise<void>;
}) {
  const { t } = useI18n();
  const [ease, setEase] = useState(0);
  const [rec, setRec] = useState<boolean | null>(null);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Sheet visible={visible} onClose={onClose} title={t('review.title', { name })}>
      <Small style={{ marginBottom: 8 }}>{t('review.ease')}</Small>
      <Stars value={ease} onChange={setEase} size={36} />
      <Small style={{ marginTop: space(5), marginBottom: 8 }}>{t('review.recommend')}</Small>
      <Row gap={2}>
        {[true, false].map((v) => (
          <Pressable key={String(v)} onPress={() => { tap(); setRec(v); }} style={[st.seg, rec === v && st.segOn]}>
            <Body style={{ color: rec === v ? colors.white : colors.ink, fontFamily: fonts.semibold }}>{v ? t('common.yes') : t('common.no')}</Body>
          </Pressable>
        ))}
      </Row>
      <View style={{ marginTop: space(5) }}>
        <Field label={t('review.comment')} value={comment} onChangeText={setComment} multiline />
      </View>
      <Button title={t('review.submit')} disabled={!ease || rec === null} loading={busy}
        onPress={async () => { setBusy(true); await onSave({ ease, wouldRecommend: rec!, comment: comment || undefined }); setBusy(false); }} />
    </Sheet>
  );
}

const st = StyleSheet.create({
  avatar: { width: 88, height: 88, borderRadius: 30, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.display, fontSize: 32, color: colors.white },
  seg: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.white },
  segOn: { backgroundColor: colors.ink },
});
