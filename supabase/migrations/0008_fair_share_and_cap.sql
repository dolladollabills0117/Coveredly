-- Approvals can no longer push an agent over their monthly plan.
-- Counts matches approved this calendar month (UTC), the same way the matching formula does.
-- The agent's row is locked first, so two approvals at the same moment can't both slip through.

create or replace function public.approve_match(mid uuid, p_agent uuid, p_score numeric) returns void
language plpgsql security definer set search_path = public as $$
declare m matches; cap int; used int;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into m from matches where id = mid and status in ('pending_approval','low_fit','waiting');
  if not found then raise exception 'Match not pending'; end if;

  select monthly_cap into cap from agents where user_id = p_agent for update;
  if not found then raise exception 'Agent not found'; end if;
  select count(*) into used from matches
    where agent_id = p_agent and status in ('active','established','reported')
      and approved_at >= (date_trunc('month', now() at time zone 'utc') at time zone 'utc');
  if used >= cap then
    raise exception '% has already used all % matches on their plan this month. Pick another agent.', name_of(p_agent), cap;
  end if;

  update matches set agent_id = p_agent, score = p_score, status = 'active', approved_at = now(),
    matched_by = case when m.agent_id = p_agent then 'Formula' else 'Admin' end where id = mid;
  perform notify_user(p_agent, 'matched', 'New lead matched ⚡', name_of(m.policyholder_id) || ' is ready to hear from you. Reach out fast!', mid);
  perform notify_user(m.policyholder_id, 'matched', 'You have a match! 🧡', 'Meet ' || name_of(p_agent) || ', your licensed agent.', mid);
  perform log_activity('match_approved', mid, 'Admin', 'You matched ' || name_of(m.policyholder_id) || ' with ' || name_of(p_agent));
end $$;
