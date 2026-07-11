-- Self-service account deletion. Run once in the Supabase SQL editor.
-- Deletes the caller's documents (and cascaded children), clients, profile, then auth user.

create or replace function public.delete_user_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.documents where user_id = uid;
  delete from public.clients where user_id = uid;
  delete from public.users_profiles where id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_user_account() from public;
grant execute on function public.delete_user_account() to authenticated;
