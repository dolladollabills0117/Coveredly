import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Body, Button, Card, Empty, Eyebrow, H1, H3, Pill, Row, Screen, Small, tap } from '../../components/ui';
import { api } from '../../lib/backend';
import { timeAgo, useLive } from '../../lib/hooks';
import { colors, fonts, radius, space } from '../../lib/theme';

/** Same flow as the Matches tab on the sheet: formula suggests, you approve. */
export default function Approvals() {
  const { data } = useLive(() => api.listPendingMatches());
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<Record<string, string>>({});

  return (
    <Screen>
      <Eyebrow>Admin</Eyebrow>
      <H1 style={{ marginTop: 4 }}>Match approvals</H1>
      <Small style={{ marginTop: 6, marginBottom: space(6) }}>
        Matches under 80% go to the policyholder first: they choose to match anyway or wait in the queue. The formula ranks every agent (hard rules: language, verified license, licensed in their state, under monthly cap, writes a line they need). Every agent at 80% or higher counts as an equally great match, and the one who has used the least of their plan this month goes first. Suggestions waiting here count toward an agent's cap. Contact info is shared only after you approve.
      </Small>
      {data && data.length === 0 && <Empty icon="checkmark-done-outline" title="All caught up" body="New policyholders will show up here as soon as they finish the quiz." />}
      <View style={{ gap: space(4) }}>
        {(data ?? []).map((p) => {
          const q = p.match.policyholder?.quiz;
          const choice = picked[p.match.id] ?? p.candidates.find((c) => c.score >= 0)?.agentId;
          return (
            <Card key={p.match.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <H3>{p.policyholderName}</H3>
                <Small>{timeAgo(p.match.createdAt)}</Small>
              </Row>
              <View style={{ marginTop: 6 }}>
                <Pill tone={p.queue === 'approval' ? 'green' : 'orange'} icon={p.queue === 'approval' ? 'checkmark-circle' : 'time-outline'}
                  label={p.queue === 'approval' ? 'Ready for approval' : p.queue === 'deciding' ? 'Under 80%: they are choosing' : 'Waiting for an 80%+ match'} />
              </View>
              <Small style={{ marginTop: 4 }}>{q?.coverage.join(', ')} · {q?.language} · {q?.contactMethod} · {q?.county} County</Small>
              <View style={{ marginTop: space(4), gap: 8 }}>
                {p.candidates.map((c) => {
                  const ok = c.score >= 0;
                  const on = choice === c.agentId;
                  return (
                    <Pressable key={c.agentId} disabled={!ok} onPress={() => { tap(); setPicked({ ...picked, [p.match.id]: c.agentId }); }}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: on ? colors.orangeSoft : colors.white, opacity: ok ? 1 : 0.55 }}>
                      <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={ok ? colors.orange : colors.inkSoft} />
                      <View style={{ flex: 1 }}>
                        <Body style={{ fontFamily: fonts.semibold }}>{c.name}</Body>
                        {!ok && <Small>{c.reasons.join(' · ')}</Small>}
                      </View>
                      <Pill label={ok ? `${c.score}` : 'No'} tone={ok ? (c.agentId === p.candidates[0].agentId ? 'orange' : 'neutral') : 'red'} />
                    </Pressable>
                  );
                })}
              </View>
              <Button title={!choice ? 'No eligible agent' : p.queue === 'approval' ? 'Approve match' : 'Match anyway'} disabled={!choice} loading={busy === p.match.id} style={{ marginTop: space(4) }}
                onPress={async () => {
                  setBusy(p.match.id); setError({ ...error, [p.match.id]: '' });
                  try { await api.approveMatch(p.match.id, choice!); }
                  catch (e) { setError({ ...error, [p.match.id]: e instanceof Error ? e.message : 'Could not approve this match.' }); }
                  finally { setBusy(null); }
                }} />
              {!!error[p.match.id] && <Small style={{ marginTop: 8, color: colors.red }}>{error[p.match.id]}</Small>}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
