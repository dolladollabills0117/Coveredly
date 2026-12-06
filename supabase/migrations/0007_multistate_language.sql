-- Coveredly now serves New Jersey, New York, Pennsylvania and Connecticut, and the
-- policyholder side of the app is available in English and Spanish.
-- agents.licensed_states already exists; agents.license now holds the agent's NPN.

alter table public.policyholders
  add column app_language text not null default 'en' check (app_language in ('en','es'));

-- Match notification no longer says "NJ agent".
create or replace function public.approve_match(mid uuid, p_agent uuid, p_score numeric) returns void
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  if not is_admin() then raise exception 'Admins only'; end if;
  select * into m from matches where id = mid and status in ('pending_approval','low_fit','waiting');
  if not found then raise exception 'Match not pending'; end if;
  update matches set agent_id = p_agent, score = p_score, status = 'active', approved_at = now(),
    matched_by = case when m.agent_id = p_agent then 'Formula' else 'Admin' end where id = mid;
  perform notify_user(p_agent, 'matched', 'New lead matched ⚡', name_of(m.policyholder_id) || ' is ready to hear from you. Reach out fast!', mid);
  perform notify_user(m.policyholder_id, 'matched', 'You have a match! 🧡', 'Meet ' || name_of(p_agent) || ', your licensed agent.', mid);
  perform log_activity('match_approved', mid, 'Admin', 'You matched ' || name_of(m.policyholder_id) || ' with ' || name_of(p_agent));
end $$;
