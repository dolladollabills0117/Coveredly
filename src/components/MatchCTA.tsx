import { router } from 'expo-router';
import { useState } from 'react';
import { useI18n } from '../i18n';
import { api } from '../lib/backend';
import { useMyMatch } from '../lib/useMyMatch';
import { Button } from './ui';

/** "Find your agent match" before a match, "Message your agent" after. */
export function MatchCTA() {
  const { match, loaded, reload } = useMyMatch();
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  if (!loaded) return null;
  if (match?.status === 'active' || match?.status === 'established')
    return <Button title={t('cta.message')} icon="chatbubbles" variant="dark" onPress={() => router.push(`/chat/${match.id}`)} />;
  if (match?.status === 'low_fit' || match?.status === 'waiting')
    return <Button title={t('cta.options')} icon="options-outline" onPress={() => router.push('/policyholder/agent')} />;
  if (match?.status === 'pending_approval')
    return <Button title={t('cta.finding')} icon="hourglass-outline" variant="outline" disabled />;
  return (
    <Button title={t('cta.find')} icon="sparkles" loading={busy}
      onPress={async () => { setBusy(true); try { await api.requestMatch(); reload(); } finally { setBusy(false); } }} />
  );
}
