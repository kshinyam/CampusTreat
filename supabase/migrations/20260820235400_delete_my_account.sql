-- Campus TREAT
-- Allow an authenticated user to permanently delete their own account.
-- The function removes known app-owned rows before deleting auth.users.
-- The whole database portion runs in one transaction: if a database delete
-- fails, the database changes roll back.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  -- Notifications may use different recipient column names across migrations.
  -- Delete rows tied to the user's TREAT Moments first.
  if to_regclass('public.notifications') is not null then
    if exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'notifications'
        and column_name = 'moment_id'
    ) then
      execute
        'delete from public.notifications
         where moment_id in (
           select id
           from public.treat_moments
           where user_id = $1
         )'
      using v_user_id;
    end if;

    if exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'notifications'
        and column_name = 'actor_id'
    ) then
      execute
        'delete from public.notifications where actor_id = $1'
      using v_user_id;
    end if;

    if exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'notifications'
        and column_name = 'user_id'
    ) then
      execute
        'delete from public.notifications where user_id = $1'
      using v_user_id;
    end if;

    if exists (
      select 1
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'notifications'
        and column_name = 'recipient_id'
    ) then
      execute
        'delete from public.notifications where recipient_id = $1'
      using v_user_id;
    end if;
  end if;

  if to_regclass('public.moment_encouragements') is not null then
    delete from public.moment_encouragements
    where sender_id = v_user_id
       or moment_id in (
         select id
         from public.treat_moments
         where user_id = v_user_id
       );
  end if;

  if to_regclass('public.treat_moment_reactions') is not null then
    delete from public.treat_moment_reactions
    where user_id = v_user_id
       or moment_id in (
         select id
         from public.treat_moments
         where user_id = v_user_id
       );
  end if;

  if to_regclass('public.friendships') is not null then
    delete from public.friendships
    where requester_id = v_user_id
       or addressee_id = v_user_id;
  end if;

  if to_regclass('public.campus_checkins') is not null then
    delete from public.campus_checkins
    where user_id = v_user_id;
  end if;

  if to_regclass('public.treat_moments') is not null then
    delete from public.treat_moments
    where user_id = v_user_id;
  end if;

  if to_regclass('public.tasks') is not null then
    delete from public.tasks
    where user_id = v_user_id;
  end if;

  if to_regclass('public.goals') is not null then
    delete from public.goals
    where user_id = v_user_id;
  end if;

  if to_regclass('public.public_profiles') is not null then
    delete from public.public_profiles
    where user_id = v_user_id;
  end if;

  if to_regclass('public.profiles') is not null then
    delete from public.profiles
    where id = v_user_id;
  end if;

  delete from auth.users
  where id = v_user_id;
end;
$$;

revoke all
on function public.delete_my_account()
from public;

revoke all
on function public.delete_my_account()
from anon;

grant execute
on function public.delete_my_account()
to authenticated;

-- Ensure the currently authenticated owner can remove their private TREAT
-- Moment images before the account row is removed.
drop policy if exists "campus_treat_delete_own_moment_images"
on storage.objects;

create policy "campus_treat_delete_own_moment_images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'treat-moments'
  and (storage.foldername(name))[1] = auth.uid()::text
);