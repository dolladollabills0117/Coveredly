/**
 * Production backend (Supabase). Turned on when EXPO_PUBLIC_SUPABASE_URL and
 * EXPO_PUBLIC_SUPABASE_ANON_KEY are set (see .env.example).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { computeStanding, latest, type StandingLead } from '../../../supabase/functions/_shared/standing';
import type { FoundingRequest, AgentQuiz, AppNotification, Backend, Match, MilestoneKey, PolicyholderQuiz, Role, User } from '../types';

let sb: SupabaseClient;
export function supabaseClient() {
  if (!sb) {
    sb = createClient(process.env.EXPO_PUBLIC_SUPABASE_URL!, process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: Platform.OS === 'web' },
    });
  }
  return sb;
}

const ok = <T,>(r: { data: T; error: { message: string } | null }) => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

async function uidOrThrow() {
  const { data } = await supabaseClient().auth.getUser();
  if (!data.user) throw new Error('Not signed in');
  return data.user.id;
}

async function profile(id: string): Promise<User | null> {
  const s = supabaseClient();
  const { data } = await s.from('profiles').select('*').eq('id', id).maybeSingle();
  if (!data) return null;
  const u: User = { id: data.id, role: data.role, email: data.email, fullName: data.full_name, phone: data.phone ?? undefined, quizDone: data.quiz_done };
  if (u.role === 'agent') {
    const { data: a } = await s.from('agents').select('plan, plan_status, removed_at, terms_version').eq('user_id', id).maybeSingle();
    u.plan = a?.plan && (a.plan_status === 'active' || a.plan_status === 'pending') ? { id: a.plan, status: a.plan_status } : null;
    u.removed = !!a?.removed_at;
    u.termsVersion = a?.terms_version ?? null;
  }
  return u;
}

const foundingFromRow = (r: any, p?: any): FoundingRequest => ({
  id: r.id, agentId: r.agent_id, status: r.status, code: r.code ?? undefined, createdAt: r.created_at,
  agentName: p?.full_name ?? '', agentEmail: p?.email ?? '',
});

const phFromRow = (r: any): PolicyholderQuiz => ({
  fullName: '', state: r.state, county: r.county ?? undefined, zip: r.zip ?? undefined, coverage: r.coverage, language: r.language,
  contactMethod: r.contact_method, explainStyle: r.explain_style, decisionStyle: r.decision_style, timing: r.timing, mattersMost: r.matters_most,
  appLanguage: r.app_language === 'es' ? 'es' : 'en',
});

async function hydrate(rows: any[]): Promise<Match[]> {
  if (!rows.length) return [];
  const s = supabaseClient();
  const ids = [...new Set(rows.flatMap((r) => [r.policyholder_id, r.agent_id]).filter(Boolean))];
  const salesRes = await s.from('policy_sales').select('id, match_id, line, sold_at').in('match_id', rows.map((r) => r.id)).order('sold_at');
  const [profiles, phs, ags] = await Promise.all([
    s.from('profiles').select('id, full_name, email, phone').in('id', ids),
    s.from('policyholders').select('*').in('user_id', ids),
    s.from('agents').select('user_id, contact_method, languages').in('user_id', ids),
  ]);
  const P = new Map((profiles.data ?? []).map((p) => [p.id, p]));
  const PH = new Map((phs.data ?? []).map((p) => [p.user_id, p]));
  const AG = new Map((ags.data ?? []).map((a) => [a.user_id, a]));
  return rows.map((r) => {
    const pp = P.get(r.policyholder_id), ap = P.get(r.agent_id), ph = PH.get(r.policyholder_id), ag = AG.get(r.agent_id);
    const milestones: Match['milestones'] = {};
    (['call', 'quote', 'sold', 'review'] as MilestoneKey[]).forEach((k) => { if (r['m_' + k]) milestones[k] = r['m_' + k]; });
    return {
      id: r.id, policyholderId: r.policyholder_id, agentId: r.agent_id, score: Number(r.score), matchedBy: r.matched_by, status: r.status,
      createdAt: r.approved_at ?? r.created_at, contactedAt: r.contacted_at ?? undefined, establishedAt: r.established_at ?? undefined, milestones, fit: r.fit ?? undefined, longTerm: !!r.long_term,
      sales: (salesRes.data ?? []).filter((x: any) => x.match_id === r.id).map((x: any) => ({ id: x.id, matchId: x.match_id, line: x.line, soldAt: x.sold_at })),
      policyholder: pp && ph ? { fullName: pp.full_name, email: pp.email, phone: pp.phone ?? undefined, quiz: { ...phFromRow(ph), fullName: pp.full_name } } : undefined,
      agent: ap ? { fullName: ap.full_name, email: ap.email, phone: ap.phone ?? undefined, contactMethod: ag?.contact_method ?? '', languages: ag?.languages ?? [] } : undefined,
    };
  });
}

async function invokeMatch(body: Record<string, unknown>) {
  const { data, error } = await supabaseClient().functions.invoke('match-policyholder', { body });
  if (error || data?.error) throw new Error(data?.error ?? error?.message);
  return data;
}

/** Builds each agent's standing from their matches, ratings, messages and reviews. */
async function standingsFor(agentIds: string[]) {
  const s = supabaseClient();
  const [agents, matches, ratings, messages, reviews] = await Promise.all([
    s.from('agents').select('user_id, warning_at, warning_reason, removed_at').in('user_id', agentIds),
    s.from('matches').select('id, agent_id, status, approved_at, created_at, contacted_at, m_call, m_quote, m_sold, long_term').in('agent_id', agentIds),
    s.from('lead_ratings').select('match_id, created_at').in('agent_id', agentIds),
    s.from('messages').select('match_id, sender_id, created_at').in('sender_id', agentIds),
    s.from('reviews').select('match_id, ease'),
  ]);
  return new Map(agentIds.map((id) => {
    const a: any = (agents.data ?? []).find((x: any) => x.user_id === id);
    const mine = (matches.data ?? []).filter((m: any) => m.agent_id === id);
    const leads: StandingLead[] = mine.map((m: any) => ({
      status: m.status, matchedAt: m.approved_at ?? m.created_at, contactedAt: m.contacted_at ?? m.m_call ?? undefined, soldAt: m.m_sold ?? undefined, longTerm: !!m.long_term,
      lastTouchAt: latest(m.contacted_at, m.m_call, m.m_quote, m.m_sold,
        ...(messages.data ?? []).filter((x: any) => x.match_id === m.id && x.sender_id === id).map((x: any) => x.created_at),
        ...(ratings.data ?? []).filter((r: any) => r.match_id === m.id).map((r: any) => r.created_at)),
    }));
    const reviewScores = (reviews.data ?? []).filter((r: any) => mine.some((m: any) => m.id === r.match_id)).map((r: any) => r.ease);
    return [id, computeStanding({ leads, reviewScores, warningAt: a?.warning_at ?? undefined, warningReason: a?.warning_reason ?? undefined, removedAt: a?.removed_at ?? undefined })];
  }));
}

export const supabaseBackend: Backend = {
  mode: 'supabase',
  async getUser() {
    const { data } = await supabaseClient().auth.getSession();
    return data.session ? profile(data.session.user.id) : null;
  },
  async signIn(email, password) {
    const { data } = ok(await supabaseClient().auth.signInWithPassword({ email: email.trim(), password }) as any) as any;
    return (await profile(data?.user?.id ?? (await uidOrThrow())))!;
  },
  async signUp(email, password, role: Role, fullName) {
    const r = await supabaseClient().auth.signUp({ email: email.trim(), password, options: { data: { role, full_name: fullName } } });
    if (r.error) throw new Error(r.error.message);
    if (!r.data.session) throw new Error('Check your email to confirm your account, then sign in.');
    return (await profile(r.data.user!.id))!;
  },
  async signOut() {
    await supabaseClient().auth.signOut();
  },

  async deleteAccount() {
    const { error } = await supabaseClient().functions.invoke('delete-account', { body: {} });
    if (error) throw new Error(error.message);
    await supabaseClient().auth.signOut();
  },

  async saveAgentQuiz(q: AgentQuiz) {
    const s = supabaseClient(); const id = await uidOrThrow();
    ok(await s.from('agents').upsert({
      user_id: id, license: q.license, licensed_states: q.licensedStates, counties: q.counties ?? [], contact_method: q.contactMethod,
      languages: q.languages, explains: q.explains, advises: q.advises, speed: q.speed, best_lead_type: q.bestLeadType, lines: q.lines,
    }));
    ok(await s.from('profiles').update({ full_name: q.fullName, phone: q.phone, quiz_done: true }).eq('id', id));
  },
  async savePolicyholderQuiz(q: PolicyholderQuiz) {
    const s = supabaseClient(); const id = await uidOrThrow();
    ok(await s.from('policyholders').upsert({
      user_id: id, state: q.state, county: q.county, zip: q.zip, coverage: q.coverage, language: q.language, contact_method: q.contactMethod,
      explain_style: q.explainStyle, decision_style: q.decisionStyle, timing: q.timing, matters_most: q.mattersMost, app_language: q.appLanguage ?? 'en',
    }));
    ok(await s.from('profiles').update({ full_name: q.fullName, phone: q.phone, quiz_done: true }).eq('id', id));
  },
  async getMyQuiz() {
    const s = supabaseClient(); const id = await uidOrThrow(); const me = await profile(id);
    if (me?.role === 'agent') {
      const { data: a } = await s.from('agents').select('*').eq('user_id', id).maybeSingle();
      return a ? { fullName: me.fullName, license: a.license, licensedStates: a.licensed_states, counties: a.counties, contactMethod: a.contact_method,
        languages: a.languages, explains: a.explains, advises: a.advises, speed: a.speed, bestLeadType: a.best_lead_type, lines: a.lines } : null;
    }
    const { data: p } = await s.from('policyholders').select('*').eq('user_id', id).maybeSingle();
    return p ? { ...phFromRow(p), fullName: me?.fullName ?? '' } : null;
  },
  async requestMatch() {
    await invokeMatch({ action: 'request' });
  },
  async acceptLowFit(matchId) { await invokeMatch({ action: 'accept', matchId }); },
  async waitForBetter(mid) { ok(await supabaseClient().rpc('wait_for_better', { mid })); },
  async recheckMatch(matchId) { return (await invokeMatch({ action: 'recheck', matchId })).score ?? -1; },

  async listMyMatches() {
    const s = supabaseClient(); const id = await uidOrThrow();
    const rows = ok(await s.from('matches').select('*').or(`agent_id.eq.${id},policyholder_id.eq.${id}`).order('created_at', { ascending: false }));
    return hydrate(rows ?? []);
  },
  async getMatch(id) {
    const rows = ok(await supabaseClient().from('matches').select('*').eq('id', id));
    return (await hydrate(rows ?? []))[0] ?? null;
  },
  async markContacted(mid) { ok(await supabaseClient().rpc('mark_contacted', { mid })); },
  async logMilestone(mid, k) { ok(await supabaseClient().rpc('log_milestone', { mid, k })); },
  async logSale(mid, lines) { ok(await supabaseClient().rpc('log_sale', { mid, p_lines: lines })); },
  async setLongTerm(mid, longTerm) { ok(await supabaseClient().rpc('set_long_term', { mid, p_long_term: longTerm })); },
  async getInsightsData() {
    const s = supabaseClient();
    const [matches, phs, sales, names] = await Promise.all([
      s.from('matches').select('id, agent_id, policyholder_id, status, approved_at, created_at, long_term').in('status', ['active', 'established', 'reported', 'replaced']),
      s.from('policyholders').select('user_id, coverage'),
      s.from('policy_sales').select('match_id, agent_id, line, sold_at'),
      s.from('profiles').select('id, full_name').eq('role', 'agent'),
    ]);
    const nameOf = (id: string) => (names.data ?? []).find((n: any) => n.id === id)?.full_name ?? '';
    const ms = matches.data ?? [];
    return {
      leads: ms.filter((m: any) => m.agent_id).map((m: any) => ({
        matchId: m.id, agentId: m.agent_id, agentName: nameOf(m.agent_id), matchedAt: m.approved_at ?? m.created_at, status: m.status, longTerm: !!m.long_term,
        requested: (phs.data ?? []).find((p: any) => p.user_id === m.policyholder_id)?.coverage ?? [],
      })),
      sales: (sales.data ?? []).flatMap((x: any) => {
        const m: any = ms.find((y: any) => y.id === x.match_id);
        return m ? [{ matchId: x.match_id, agentId: x.agent_id, agentName: nameOf(x.agent_id), line: x.line, matchedAt: m.approved_at ?? m.created_at, soldAt: x.sold_at, longTerm: !!m.long_term }] : [];
      }),
    };
  },
  async rateLead(mid, r) { ok(await supabaseClient().rpc('rate_lead', { mid, p_fit: r.fit, p_vs: r.vsUsual, p_note: r.note ?? null })); },
  async listRatings(mid) {
    const rows = ok(await supabaseClient().from('lead_ratings').select('*').eq('match_id', mid).order('created_at', { ascending: false }));
    return (rows ?? []).map((r: any) => ({ id: r.id, matchId: r.match_id, fit: r.fit, vsUsual: r.vs_usual, note: r.note, createdAt: r.created_at }));
  },
  async reportLead(mid, reason, details) { ok(await supabaseClient().rpc('report_lead', { mid, p_reason: reason, p_details: details ?? null })); },
  async getReport(mid) {
    const { data: r } = await supabaseClient().from('lead_reports').select('*').eq('match_id', mid).order('created_at', { ascending: false }).limit(1).maybeSingle();
    return r ? { id: r.id, matchId: r.match_id, agentId: r.agent_id, reason: r.reason, details: r.details, status: r.status, createdAt: r.created_at } : null;
  },
  async submitReview(mid, r) {
    ok(await supabaseClient().rpc('submit_review', { mid, p_ease: r.ease, p_recommend: r.wouldRecommend, p_comment: r.comment ?? null }));
  },

  async listMessages(mid) {
    const rows = ok(await supabaseClient().from('messages').select('*').eq('match_id', mid).order('created_at'));
    return (rows ?? []).map((m: any) => ({ id: m.id, matchId: m.match_id, senderId: m.sender_id, body: m.body, createdAt: m.created_at }));
  },
  async sendMessage(mid, body) { ok(await supabaseClient().from('messages').insert({ match_id: mid, body })); },

  async listNotifications() {
    const rows = ok(await supabaseClient().from('notifications').select('*').order('created_at', { ascending: false }).limit(50));
    return (rows ?? []).map((n: any): AppNotification => ({ id: n.id, userId: n.user_id, kind: n.kind, title: n.title, body: n.body, matchId: n.match_id, read: n.read, createdAt: n.created_at }));
  },
  async markNotificationRead(id) { ok(await supabaseClient().from('notifications').update({ read: true }).eq('id', id)); },

  async listPendingMatches() {
    const s = supabaseClient();
    const order: Record<string, number> = { pending_approval: 0, low_fit: 1, waiting: 2 };
    const rows = ok(await s.from('matches').select('*').in('status', Object.keys(order)).order('created_at'));
    const matches = (await hydrate(rows ?? [])).sort((a, b) => order[a.status] - order[b.status]);
    return Promise.all(matches.map(async (m) => {
      const { data } = await s.functions.invoke('match-policyholder', { body: { action: 'rank', policyholderId: m.policyholderId } });
      const ranked: any[] = data?.ranked ?? [];
      const top = ranked[0]?.score >= 0 ? ranked[0] : null;
      return {
        queue: m.status === 'pending_approval' ? 'approval' as const : m.status === 'low_fit' ? 'deciding' as const : 'waiting' as const,
        match: m, policyholderName: m.policyholder?.fullName ?? '', suggestedAgentName: top?.name ?? null,
        candidates: ranked.map((r) => ({ agentId: r.agentId, name: r.name, score: r.score, reasons: r.reasons })),
      };
    }));
  },
  async approveMatch(mid, agentId) {
    const s = supabaseClient();
    const { data } = await s.functions.invoke('match-policyholder', {
      body: { action: 'rank', policyholderId: (await this.getMatch(mid))?.policyholderId },
    });
    const score = (data?.ranked ?? []).find((r: any) => r.agentId === agentId)?.score ?? -1;
    ok(await s.rpc('approve_match', { mid, p_agent: agentId, p_score: score }));
  },
  async listReports() {
    const s = supabaseClient();
    const rows = ok(await s.from('lead_reports').select('*').order('created_at', { ascending: false }));
    const matches = await hydrate(ok(await s.from('matches').select('*').in('id', (rows ?? []).map((r: any) => r.match_id))) ?? []);
    return (rows ?? []).map((r: any) => {
      const m = matches.find((x) => x.id === r.match_id);
      return { id: r.id, matchId: r.match_id, agentId: r.agent_id, reason: r.reason, details: r.details, status: r.status, createdAt: r.created_at,
        agentName: m?.agent?.fullName ?? '', policyholderName: m?.policyholder?.fullName ?? '' };
    });
  },
  async resolveReport(rid, approve) { ok(await supabaseClient().rpc('resolve_report', { rid, p_approve: approve })); },
  async listActivity() {
    const rows = ok(await supabaseClient().from('activity').select('*').order('created_at', { ascending: false }).limit(200));
    return (rows ?? []).map((a: any) => ({ id: a.id, type: a.type, matchId: a.match_id, actorName: a.actor_name, text: a.text, createdAt: a.created_at }));
  },
  async listPolicyholders() {
    const s = supabaseClient();
    const [profiles, phs, matches, agents] = await Promise.all([
      s.from('profiles').select('id, full_name, email, phone, created_at').eq('role', 'policyholder').order('created_at', { ascending: false }),
      s.from('policyholders').select('*'),
      s.from('matches').select('*').order('created_at', { ascending: false }),
      s.from('profiles').select('id, full_name').eq('role', 'agent'),
    ]);
    const open = ['low_fit', 'waiting', 'pending_approval', 'active', 'established'];
    return (profiles.data ?? []).map((p: any) => {
      const q = (phs.data ?? []).find((x: any) => x.user_id === p.id);
      const mine = (matches.data ?? []).filter((m: any) => m.policyholder_id === p.id);
      const m: any = mine.find((x: any) => open.includes(x.status)) ?? mine[0];
      return {
        id: p.id, fullName: p.full_name, email: p.email, phone: p.phone ?? undefined, joinedAt: p.created_at,
        quiz: q ? { ...phFromRow(q), fullName: p.full_name } : undefined,
        matchStatus: m ? m.status : 'none', matchId: m?.id, score: m && Number(m.score) >= 0 ? Number(m.score) : undefined,
        agentName: (agents.data ?? []).find((a: any) => a.id === m?.agent_id)?.full_name,
        milestonesDone: m ? ['m_call', 'm_quote', 'm_sold', 'm_review'].filter((k) => m[k]).length : 0,
      };
    });
  },
  async listAgents() {
    const s = supabaseClient();
    const [agents, profiles, matches] = await Promise.all([
      s.from('agents').select('*'), s.from('profiles').select('id, full_name, email').eq('role', 'agent'), s.from('matches').select('agent_id, status, m_sold, approved_at'),
    ]);
    const month = new Date().toISOString().slice(0, 7);
    const standings = await standingsFor((agents.data ?? []).map((a: any) => a.user_id));
    return (agents.data ?? []).map((a: any) => {
      const p = (profiles.data ?? []).find((x: any) => x.id === a.user_id);
      const mine = (matches.data ?? []).filter((m: any) => m.agent_id === a.user_id);
      return { id: a.user_id, fullName: p?.full_name ?? '', email: p?.email ?? '', license: a.license, verified: a.verified, monthlyCap: a.monthly_cap,
        plan: a.plan_status === 'active' ? a.plan : a.plan_status ? `${a.plan} (${a.plan_status})` : null,
        licensedStates: a.licensed_states ?? [],
        matchedThisMonth: mine.filter((m: any) => m.approved_at?.startsWith(month) && m.status !== 'replaced').length,
        closed: mine.filter((m: any) => m.m_sold).length,
        standing: standings.get(a.user_id)!, termsAcceptedAt: a.terms_accepted_at, termsVersion: a.terms_version };
    });
  },
  async getMyStanding() {
    const id = await uidOrThrow();
    return (await standingsFor([id])).get(id)!;
  },
  async acceptAgentTerms(version) { ok(await supabaseClient().rpc('accept_agent_terms', { p_version: version })); },
  async issueWarning(agentId, reason) { ok(await supabaseClient().rpc('issue_agent_warning', { p_agent: agentId, p_reason: reason })); },
  async clearWarning(agentId) { ok(await supabaseClient().rpc('clear_agent_warning', { p_agent: agentId })); },
  async removeAgent(agentId) {
    const { data, error } = await supabaseClient().functions.invoke('remove-agent', { body: { agentId } });
    if (error || data?.error) throw new Error(data?.error ?? error?.message);
  },
  async setAgentVerified(id, verified) {
    ok(await supabaseClient().from('agents').update({ verified }).eq('user_id', id));
    if (verified) await invokeMatch({ action: 'recheckQueue' }).catch(() => {}); // a new agent may help people waiting
  },

  async startCheckout(plan) {
    const { data, error } = await supabaseClient().functions.invoke('create-checkout', { body: { plan } });
    if (error || data?.error) throw new Error(data?.error ?? error?.message);
    return { url: data.url };
  },
  async requestFounding() { ok(await supabaseClient().rpc('request_founding')); },
  async getMyFoundingRequest() {
    const id = await uidOrThrow();
    const { data } = await supabaseClient().from('founding_requests').select('*').eq('agent_id', id).maybeSingle();
    return data ? foundingFromRow(data) : null;
  },
  async redeemFoundingCode(code) { ok(await supabaseClient().rpc('redeem_founding_code', { p_code: code })); },
  async listFoundingRequests() {
    const s = supabaseClient();
    const rows = ok(await s.from('founding_requests').select('*').order('created_at', { ascending: false })) ?? [];
    const { data: ps } = await s.from('profiles').select('id, full_name, email').in('id', rows.map((r: any) => r.agent_id));
    return rows.map((r: any) => foundingFromRow(r, (ps ?? []).find((p: any) => p.id === r.agent_id)));
  },
  async approveFounding(rid) { return ok(await supabaseClient().rpc('approve_founding', { rid })) as string; },

  subscribe(cb) {
    const ch = supabaseClient().channel('coveredly-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, cb)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, cb)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, cb)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'agents' }, cb)
      .subscribe();
    const { data } = supabaseClient().auth.onAuthStateChange(() => cb());
    return () => { supabaseClient().removeChannel(ch); data.subscription.unsubscribe(); };
  },
};
