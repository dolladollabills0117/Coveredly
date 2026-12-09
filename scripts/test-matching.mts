// Sanity checks: the TypeScript port must give the same numbers as the Google Sheet formula.
import { fitSummary, rankAgents, scoreAgent, suggestAgent, type AgentProfile, type PolicyholderProfile } from '../supabase/functions/_shared/matching.ts';
import assert from 'node:assert/strict';
import { computeStanding } from '../supabase/functions/_shared/standing.ts';
import { computeInsights } from '../src/lib/insights.ts';

const ph: PolicyholderProfile = { state: 'New Jersey', county: 'Essex', coverage: ['Auto', 'Renters'], language: 'Spanish',
  contactMethod: 'Text or chat 💬', explainStyle: 'Walk me through it with examples', decisionStyle: "Show me 2 or 3 and I'll pick",
  timing: 'ASAP', mattersMost: 'Fast answers' };
const base: AgentProfile = { id: 'a', name: 'A', verified: true, licensedStates: ['New Jersey'], contactMethod: 'Email 📧',
  languages: ['English', 'Spanish'], explains: 'Short and simple', advises: 'I present 2 or 3 options', speed: 'Same day',
  bestLeadType: 'Renewing soon', lines: ['Auto'], monthlyCap: 6, matchedThisMonth: 0 };

// Hand calc (sheet): cov 25*1/2=12.5, contact 20*.5=10, explain 15*.5=7.5, decision 15*1=15, timing 10*.5=5, speed 15*.5=7.5
// pts=57.5, max=100 -> 57.5
assert.equal(scoreAgent(ph, base).score, 57.5);
// Not "Fast answers": speed weight 5, max 90. pts = 12.5+10+7.5+15+5+2.5 = 52.5 -> 58.3
assert.equal(scoreAgent({ ...ph, mattersMost: 'Best price' }, base).score, 58.3);
// Hard rules
assert.equal(scoreAgent(ph, { ...base, languages: ['English'] }).score, -1);
assert.equal(scoreAgent(ph, { ...base, verified: false }).score, -1);
assert.equal(scoreAgent(ph, { ...base, matchedThisMonth: 6 }).score, -1);
assert.equal(scoreAgent(ph, { ...base, subscribed: false }).score, -1);
assert.equal(scoreAgent(ph, { ...base, lines: ['Life'] }).score, -1);
assert.equal(scoreAgent(ph, { ...base, licensedStates: ['New York'] }).score, -1);
assert.equal(scoreAgent({ ...ph, language: 'Either one is fine' }, { ...base, languages: ['English'] }).score, -1); // old "no preference" answer no longer matches anyone
// Perfect agent = 100
const perfect = { ...base, id: 'p', contactMethod: 'Text or chat 💬', explains: 'With examples and stories', speed: 'Within an hour',
  bestLeadType: 'Ready to buy now', lines: ['Auto', 'Home, renters or condo'] };
assert.equal(scoreAgent(ph, perfect).score, 100);
assert.equal(suggestAgent(ph, [base, perfect])?.agentId, 'p');
assert.equal(suggestAgent(ph, [{ ...base, verified: false }]), null);
// Landlord / dwelling fire: only agents who write it qualify; half credit when they write 1 of 2 needed lines
const landlordPh = { ...ph, coverage: ['Landlord / dwelling fire'] };
assert.equal(scoreAgent(landlordPh, base).score, -1);
assert.ok(scoreAgent(landlordPh, { ...base, lines: ['Landlord / dwelling fire'] }).score > 0);
const both = { ...ph, coverage: ['Auto', 'Landlord / dwelling fire'] };
assert.equal(scoreAgent(both, base).breakdown!.coverageFit, 12.5);
const fit = fitSummary(scoreAgent(ph, base), ph);
assert.deepEqual(fit.map((f) => f.level), ['partial', 'partial', 'partial', 'great', 'partial', 'partial']);
assert.ok(fitSummary(scoreAgent(ph, perfect), ph).every((f) => f.level === 'great'));
// ---- Agent standing
const now = new Date('2026-11-12T12:00:00Z');
const ago = (d: number) => new Date(now.getTime() - d * 86400_000).toISOString();
const good = computeStanding({ now, reviewScores: [5, 4, 5], leads: [
  { status: 'active', matchedAt: ago(5), contactedAt: ago(4.9), lastTouchAt: ago(1) },
  { status: 'established', matchedAt: ago(40), contactedAt: ago(39.9), soldAt: ago(20), lastTouchAt: ago(20) },
] });
assert.equal(good.status, 'good');
const idle = computeStanding({ now, reviewScores: [], leads: [{ status: 'active', matchedAt: ago(5) }] });
assert.equal(idle.status, 'attention');
assert.equal(idle.checks.find((c) => c.id === 'contact')!.ok, false);
const badReviews = computeStanding({ now, reviewScores: [2, 2, 3], leads: [] });
assert.equal(badReviews.checks.find((c) => c.id === 'reviews')!.ok, false);
assert.equal(computeStanding({ now, reviewScores: [1, 1], leads: [] }).checks.find((c) => c.id === 'reviews')!.ok, true); // too few to judge
const noClose = computeStanding({ now, reviewScores: [], leads: Array.from({ length: 6 }, () => ({ status: 'active', matchedAt: ago(45), contactedAt: ago(44), lastTouchAt: ago(2) })) });
assert.equal(noClose.checks.find((c) => c.id === 'closing')!.ok, false);
assert.equal(noClose.status, 'good'); // sales in progress never affect standing
const lt = computeStanding({ now, reviewScores: [], leads: Array.from({ length: 6 }, () => ({ status: 'active', matchedAt: ago(45), contactedAt: ago(44), lastTouchAt: ago(50), longTerm: true })) });
assert.equal(lt.checks.find((c) => c.id === 'closing')!.ok, true); // long-term leads aren't counted
assert.equal(lt.checks.find((c) => c.id === 'followup')!.ok, true); // 60-day check-in window for long-term
assert.equal(computeStanding({ now, reviewScores: [], leads: [{ status: 'active', matchedAt: ago(45), contactedAt: ago(44), lastTouchAt: ago(50) }] }).checks.find((c) => c.id === 'followup')!.ok, false);
const warned = computeStanding({ now, reviewScores: [], leads: [], warningAt: ago(10), warningReason: 'test' });
assert.equal(warned.status, 'warning');
assert.equal(warned.warningDaysLeft, 20);
assert.equal(computeStanding({ now, reviewScores: [], leads: [], warningAt: ago(31) }).warningDaysLeft, 0);
// ---- Four states (NJ, NY, PA, CT)
const nyPh = { ...ph, state: 'New York', county: 'Essex' };
assert.equal(scoreAgent(nyPh, base).score, -1); // base agent only licensed in NJ
assert.ok(scoreAgent(nyPh, { ...base, licensedStates: ['New Jersey', 'New York'] }).score > 0);
// County tie-break uses "County, ST" so Essex NY doesn't match Essex NJ
const twin = (id: string, counties: string[]) => ({ ...perfect, id, licensedStates: ['New Jersey', 'New York'], counties });
assert.equal(rankAgents(nyPh, [twin('nj-essex', ['Essex, NJ']), twin('ny-essex', ['Essex, NY'])])[0].agentId, 'ny-essex');
const ctPh = { ...ph, state: 'Connecticut', county: 'Fairfield' };
assert.equal(rankAgents(ctPh, [twin('x', []), { ...twin('ct', ['Fairfield, CT']), licensedStates: ['Connecticut'] }].map((a) => ({ ...a, licensedStates: ['Connecticut'] })))[0].agentId, 'ct');
assert.equal(scoreAgent({ ...ph, language: 'Korean' }, { ...base, languages: ['English'] }).score, -1);
assert.equal(scoreAgent({ ...ph, language: 'Korean' }, { ...base, languages: ['English', 'Korean'] }).score > 0, true);
console.log('✓ matching formula matches the Google Sheet (16 checks)');
console.log('✓ four-state + language matching (6 checks)');
// ---- Fair share: every agent at 80%+ counts as equal; least of their plan used goes first
const close = { ...perfect, id: 'close', bestLeadType: 'Renewing soon' }; // 95
const far = { ...perfect, id: 'far', speed: 'Same day' }; // 92.5, still a great match
assert.equal(scoreAgent(ph, close).score, 95);
assert.equal(rankAgents(ph, [{ ...perfect, monthlyCap: 24, matchedThisMonth: 10 }, { ...close, matchedThisMonth: 1 }])[0].agentId, 'close');
assert.equal(rankAgents(ph, [{ ...perfect, monthlyCap: 24, matchedThisMonth: 10 }, { ...close, matchedThisMonth: 5 }])[0].agentId, 'p'); // close has used more of their plan
assert.equal(rankAgents(ph, [{ ...perfect, monthlyCap: 24, matchedThisMonth: 20 }, far])[0].agentId, 'far'); // any 80%+ agent counts as equal
assert.equal(rankAgents(ph, [{ ...perfect, matchedThisMonth: 1 }, { ...base, id: 'low' }])[0].agentId, 'p'); // 57.5% agent never jumps ahead of a great match
assert.equal(scoreAgent(ph, { ...base, bestLeadType: 'Ready to buy now' }).score, 62.5);
assert.equal(rankAgents(ph, [{ ...base, id: 'b2', bestLeadType: 'Ready to buy now', matchedThisMonth: 3 }, base])[0].agentId, 'a'); // under 80%: within 5 points still shared
assert.equal(rankAgents(ph, [close, perfect])[0].agentId, 'p'); // same plan use: better fit first
assert.equal(rankAgents(ph, [{ ...perfect, matchedThisMonth: 6 }, close])[0].agentId, 'close'); // full agents are skipped
// Final tie-breaker: whoever has waited longest since their last match (never matched goes first)
const tieA = { ...perfect, id: 'recent', lastMatchedAt: '2026-12-08T10:00:00Z' };
const tieB = { ...perfect, id: 'waiting', lastMatchedAt: '2026-11-02T10:00:00Z' };
assert.equal(rankAgents(ph, [tieA, tieB])[0].agentId, 'waiting');
assert.equal(rankAgents(ph, [tieA, tieB, { ...perfect, id: 'new', lastMatchedAt: null }])[0].agentId, 'new');
assert.equal(rankAgents(ph, [{ ...tieB, matchedThisMonth: 1 }, tieA])[0].agentId, 'recent'); // plan share still comes first
console.log('✓ fair share between great matches (12 checks)');
// A brand-new lead (matched today, not contacted yet) doesn't count against staying in touch
const fresh = computeStanding({ now, reviewScores: [], leads: [
  { status: 'active', matchedAt: ago(30), contactedAt: ago(29.9), lastTouchAt: ago(1) },
  { status: 'active', matchedAt: ago(0.1) },
] });
assert.equal(fresh.status, 'good');
console.log('✓ agent standing rules (14 checks)');

// ---- Sales insights
const L = (id: string, agentId: string, req: string[], d: number) => ({ matchId: id, agentId, agentName: agentId, matchedAt: ago(d), requested: req, status: 'active' as const });
const S = (id: string, agentId: string, line: string, matched: number, sold: number) => ({ matchId: id, agentId, agentName: agentId, line, matchedAt: ago(matched), soldAt: ago(sold) });
const data = {
  leads: [L('a', 'x', ['Auto'], 50), L('b', 'x', ['Auto', 'Life'], 200), L('c', 'y', ['Life'], 300), L('d', 'y', ['Auto'], 10)],
  sales: [S('a', 'x', 'Auto', 50, 40), S('b', 'x', 'Auto', 200, 190), S('b', 'x', 'Life', 200, 100), S('c', 'y', 'Life', 300, 180)],
};
const all = computeInsights(data as any, { range: 'all', now });
const auto = all.lines.find((l) => l.line === 'Auto')!;
assert.equal(auto.sold, 2); assert.equal(auto.avgDays, 10); assert.equal(auto.requested, 3); assert.equal(auto.requestedAndSold, 2);
const life = all.lines.find((l) => l.line === 'Life')!;
assert.equal(life.medianDays, 110); assert.equal(life.suggestedWindow, null); // fewer than 5 sales
assert.equal(computeInsights(data as any, { range: '90d', now }).totalSold, 1);
assert.equal(computeInsights(data as any, { range: 'all', agentId: 'y', now }).totalSold, 1);
const many = { leads: [], sales: [10, 20, 30, 40, 100].map((d, i) => S('m' + i, 'x', 'Life', 200, 200 - d)) };
assert.equal(computeInsights(many as any, { range: 'all', now }).lines.find((l) => l.line === 'Life')!.suggestedWindow, 40);
console.log('✓ sales insights math (10 checks)');
