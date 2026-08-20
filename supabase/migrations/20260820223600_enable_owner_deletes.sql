-- Allow signed-in users to delete their own Campus TREAT data.
-- The UI already scopes deletes by user_id; these RLS policies enforce
-- the same rule at the database/storage layer.

alter table public.goals enable row level security;
alter table public.treat_moments enable row level security;

drop policy if exists "campus_treat_delete_own_goals"
on public.goals;

create policy "campus_treat_delete_own_goals"
on public.goals
for delete
to authenticated
using (auth.uid() = user_id);

drop policy if exists "campus_treat_delete_own_moments"
on public.treat_moments;

create policy "campus_treat_delete_own_moments"
on public.treat_moments
for delete
to authenticated
using (auth.uid() = user_id);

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