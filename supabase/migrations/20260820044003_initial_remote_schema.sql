set local check_function_bodies = off;

alter default privileges for role "postgres" in schema "public" revoke all on sequences from "anon";

alter default privileges for role "postgres" in schema "public" revoke all on sequences from "authenticated";

alter default privileges for role "postgres" in schema "public" revoke all on sequences from "service_role";

alter default privileges for role "postgres" in schema "public" revoke all on tables from "anon";

alter default privileges for role "postgres" in schema "public" revoke all on tables from "authenticated";

alter default privileges for role "postgres" in schema "public" revoke all on tables from "service_role";

create table "public"."campus_checkins" (
  "id"          uuid                     not null default gen_random_uuid(),
  "user_id"     uuid                     not null,
  "location_id" uuid                     not null,
  "started_at"  timestamp with time zone not null default now(),
  "expires_at"  timestamp with time zone not null default (now() + '02:00:00'::interval),
  "ended_at"    timestamp with time zone,
  "created_at"  timestamp with time zone not null default now(),
  constraint "campus_checkins_pkey" primary key (id)
);

alter table "public"."campus_checkins"
  enable row level security;

create table "public"."campus_locations" (
  "id"          uuid                     not null default gen_random_uuid(),
  "campus_code" text                     not null,
  "name"        text                     not null,
  "short_name"  text                     not null,
  "category"    text                     not null default 'study'::text,
  "latitude"    double precision         not null,
  "longitude"   double precision         not null,
  "is_active"   boolean                  not null default true,
  "created_at"  timestamp with time zone not null default now(),
  constraint "campus_locations_campus_code_name_key" unique (campus_code, name),
  constraint "campus_locations_pkey" primary key (id)
);

alter table "public"."campus_locations"
  enable row level security;

create table "public"."friendships" (
  "id"           uuid                     not null default gen_random_uuid(),
  "requester_id" uuid                     not null,
  "addressee_id" uuid                     not null,
  "status"       text                     not null default 'pending'::text,
  "created_at"   timestamp with time zone not null default now(),
  "updated_at"   timestamp with time zone not null default now(),
  constraint "friendships_not_self" check ((requester_id <> addressee_id)),
  constraint "friendships_pkey" primary key (id),
  constraint "friendships_status_check" check ((status = ANY (ARRAY['pending'::text, 'accepted'::text])))
);

alter table "public"."friendships"
  enable row level security;

create table "public"."goals" (
  "id"              uuid                     not null default gen_random_uuid(),
  "user_id"         uuid                     not null,
  "title"           text                     not null,
  "deadline"        date                     not null,
  "treat"           text                     not null,
  "created_at"      timestamp with time zone not null default now(),
  "completed_at"    timestamp with time zone,
  "treat_earned_at" timestamp with time zone,
  constraint "goals_pkey" primary key (id)
);

alter table "public"."goals"
  enable row level security;

create table "public"."moment_encouragements" (
  "id"         uuid                     not null default gen_random_uuid(),
  "moment_id"  uuid                     not null,
  "sender_id"  uuid                     not null,
  "message"    text                     not null,
  "created_at" timestamp with time zone not null default now(),
  constraint "encouragement_message_length" check (((char_length(TRIM(BOTH FROM message)) >= 1) AND (char_length(TRIM(BOTH FROM message)) <= 120))),
  constraint "moment_encouragements_pkey" primary key (id),
  constraint "one_encouragement_per_friend_per_moment" unique (moment_id, sender_id)
);

alter table "public"."moment_encouragements"
  enable row level security;

create table "public"."notifications" (
  "id"               uuid                     not null default gen_random_uuid(),
  "user_id"          uuid                     not null,
  "actor_id"         uuid                     not null,
  "kind"             text                     not null,
  "moment_id"        uuid,
  "encouragement_id" uuid,
  "message"          text                     not null,
  "is_read"          boolean                  not null default false,
  "created_at"       timestamp with time zone not null default now(),
  constraint "notifications_kind_check" check ((kind = 'encouragement'::text)),
  constraint "notifications_pkey" primary key (id)
);

alter table "public"."notifications"
  enable row level security;

create table "public"."profiles" (
  "id"               uuid                     not null,
  "email"            text                     not null,
  "username"         text,
  "university"       text                     not null default 'George Mason University'::text,
  "current_streak"   integer                  not null default 0,
  "longest_streak"   integer                  not null default 0,
  "treats_earned"    integer                  not null default 0,
  "map_visibility"   text                     not null default 'friends'::text,
  "created_at"       timestamp with time zone not null default now(),
  "last_streak_date" date,
  constraint "profiles_pkey" primary key (id)
);

alter table "public"."profiles"
  enable row level security;

create table "public"."public_profiles" (
  "user_id"    uuid                     not null,
  "username"   text                     not null,
  "university" text                     not null default 'George Mason University'::text,
  "created_at" timestamp with time zone not null default now(),
  "updated_at" timestamp with time zone not null default now(),
  constraint "public_profiles_pkey" primary key (user_id)
);

alter table "public"."public_profiles"
  enable row level security;

create table "public"."tasks" (
  "id"           uuid                     not null default gen_random_uuid(),
  "goal_id"      uuid                     not null,
  "user_id"      uuid                     not null,
  "title"        text                     not null,
  "completed"    boolean                  not null default false,
  "created_at"   timestamp with time zone not null default now(),
  "completed_at" timestamp with time zone,
  constraint "tasks_pkey" primary key (id)
);

alter table "public"."tasks"
  enable row level security;

create table "public"."treat_moment_reactions" (
  "id"         uuid                     not null default gen_random_uuid(),
  "moment_id"  uuid                     not null,
  "user_id"    uuid                     not null,
  "reaction"   text                     not null,
  "created_at" timestamp with time zone not null default now(),
  "updated_at" timestamp with time zone not null default now(),
  constraint "treat_moment_reactions_moment_id_user_id_key" unique (moment_id, user_id),
  constraint "treat_moment_reactions_pkey" primary key (id),
  constraint "treat_moment_reactions_reaction_check" check ((reaction = ANY (ARRAY['👏'::text, '🔥'::text, '💪'::text, '🎯'::text, '🎉'::text])))
);

alter table "public"."treat_moment_reactions"
  enable row level security;

create table "public"."treat_moments" (
  "id"          uuid                     not null default gen_random_uuid(),
  "user_id"     uuid                     not null,
  "goal_id"     uuid                     not null,
  "location_id" uuid                     not null,
  "image_path"  text                     not null,
  "caption"     text,
  "created_at"  timestamp with time zone not null default now(),
  constraint "treat_moments_pkey" primary key (id),
  constraint "treat_moments_user_id_goal_id_key" unique (user_id, goal_id)
);

alter table "public"."treat_moments"
  enable row level security;

alter table "public"."friendships"
  add column "pair_key" text generated always as (
CASE
    when ((requester_id)::text < (addressee_id)::text) THEN (((requester_id)::text || ':'::text) || (addressee_id)::text)
    ELSE (((addressee_id)::text || ':'::text) || (requester_id)::text)
end) stored;

create or replace function public.create_encouragement_notification()
  returns trigger
  language plpgsql
  security definer
  set search_path to ''
  AS $function$

declare

  v_owner_id uuid;

begin

  select
    tm.user_id

  into
    v_owner_id

  from public.treat_moments tm

  where tm.id =
    new.moment_id;


  if v_owner_id is null then

    return new;

  end if;


  if v_owner_id =
     new.sender_id then

    return new;

  end if;


  insert into public.notifications (
    user_id,
    actor_id,
    kind,
    moment_id,
    encouragement_id,
    message
  )

  values (
    v_owner_id,
    new.sender_id,
    'encouragement',
    new.moment_id,
    new.id,
    new.message
  );


  return new;

end;

$function$;

create or replace function public.end_campus_checkin()
  returns void
  language plpgsql
  set search_path to ''
  AS $function$
begin

  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;


  update public.campus_checkins
  set ended_at = now()
  where user_id = auth.uid()
  and ended_at is null;

end;
$function$;

create or replace function public.get_campus_activity()
  returns table (
    location_id  uuid,
    active_count bigint
  )
  language sql
  stable
  security definer
  set search_path to ''
  AS $function$
  select
    c.location_id,
    count(*) as active_count

  from public.campus_checkins c

  where c.ended_at is null
  and c.expires_at > now()

  group by c.location_id;
$function$;

create or replace function public.set_campus_checkin (
  p_location_id uuid
)
  returns void
  language plpgsql
  set search_path to ''
  AS $function$
begin

  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;


  if not exists (
    select 1
    from public.campus_locations
    where id = p_location_id
    and is_active = true
  ) then

    raise exception 'Campus location not found';

  end if;


  /*
    End any previous check-in.
  */

  update public.campus_checkins
  set ended_at = now()
  where user_id = auth.uid()
  and ended_at is null;


  /*
    Start the new check-in.
  */

  insert into public.campus_checkins (
    user_id,
    location_id,
    started_at,
    expires_at
  )
  values (
    auth.uid(),
    p_location_id,
    now(),
    now() + interval '2 hours'
  );

end;
$function$;

create or replace function public.set_task_completion (
  p_task_id   uuid,
  p_completed boolean
)
  returns void
  language plpgsql
  set search_path to ''
  AS $function$
declare
  v_user_id uuid;
  v_goal_id uuid;
  v_was_completed boolean;

  v_today date :=
    (now() at time zone 'America/New_York')::date;

  v_last_streak_date date;
  v_current_streak integer;
  v_longest_streak integer;

  v_treat_earned_at timestamptz;
begin

  select
    t.user_id,
    t.goal_id,
    t.completed
  into
    v_user_id,
    v_goal_id,
    v_was_completed
  from public.tasks t
  where t.id = p_task_id
  and t.user_id = auth.uid();

  if v_user_id is null then
    raise exception 'Task not found or access denied';
  end if;


  update public.tasks
  set
    completed = p_completed,

    completed_at =
      case
        when p_completed then
          coalesce(completed_at, now())
        else
          null
      end

  where id = p_task_id
  and user_id = auth.uid();


  /*
    STREAK LOGIC

    Only run this when a task changes
    from incomplete -> complete.
  */

  if p_completed = true
     and v_was_completed = false then

    select
      current_streak,
      longest_streak,
      last_streak_date
    into
      v_current_streak,
      v_longest_streak,
      v_last_streak_date
    from public.profiles
    where id = v_user_id;


    if v_last_streak_date is null then

      v_current_streak := 1;

    elsif v_last_streak_date = v_today then

      /*
        Already completed something today.
        Do not increase streak again.
      */

      v_current_streak :=
        coalesce(v_current_streak, 1);

    elsif v_last_streak_date =
          (v_today - 1) then

      v_current_streak :=
        coalesce(v_current_streak, 0) + 1;

    else

      /*
        Last activity was more than one
        day ago, so start a new streak.
      */

      v_current_streak := 1;

    end if;


    v_longest_streak :=
      greatest(
        coalesce(v_longest_streak, 0),
        coalesce(v_current_streak, 1)
      );


    update public.profiles
    set
      current_streak = v_current_streak,
      longest_streak = v_longest_streak,
      last_streak_date = v_today

    where id = v_user_id;

  end if;


  /*
    TREAT LOGIC
  */

  if p_completed = true then

    if not exists (
      select 1
      from public.tasks
      where goal_id = v_goal_id
      and completed = false
    ) then

      select
        treat_earned_at
      into
        v_treat_earned_at
      from public.goals
      where id = v_goal_id
      and user_id = v_user_id;


      /*
        Only reward the goal once.
      */

      if v_treat_earned_at is null then

        update public.goals
        set
          completed_at =
            coalesce(completed_at, now()),

          treat_earned_at = now()

        where id = v_goal_id
        and user_id = v_user_id;


        update public.profiles
        set
          treats_earned =
            treats_earned + 1

        where id = v_user_id;

      end if;

    end if;

  end if;

end;
$function$;

alter table "public"."campus_checkins"
  add constraint "campus_checkins_user_id_fkey" foreign key (user_id) references auth.users(id) on delete cascade;

alter table "public"."campus_checkins"
  add constraint "campus_checkins_location_id_fkey" foreign key (location_id) references public.campus_locations(id) on delete cascade;

alter table "public"."friendships"
  add constraint "friendships_addressee_id_fkey" foreign key (addressee_id) references auth.users(id) on delete cascade;

alter table "public"."friendships"
  add constraint "friendships_requester_id_fkey" foreign key (requester_id) references auth.users(id) on delete cascade;

alter table "public"."friendships"
  add constraint "friendships_unique_pair" unique (pair_key);

alter table "public"."goals"
  add constraint "goals_user_id_fkey" foreign key (user_id) references auth.users(id) on delete cascade;

alter table "public"."moment_encouragements"
  add constraint "moment_encouragements_sender_id_fkey" foreign key (sender_id) references auth.users(id) on delete cascade;

alter table "public"."notifications"
  add constraint "notifications_actor_id_fkey" foreign key (actor_id) references auth.users(id) on delete cascade;

alter table "public"."notifications"
  add constraint "notifications_encouragement_id_fkey" foreign key (encouragement_id) references public.moment_encouragements(id) on delete cascade;

alter table "public"."notifications"
  add constraint "notifications_user_id_fkey" foreign key (user_id) references auth.users(id) on delete cascade;

alter table "public"."profiles"
  add constraint "profiles_id_fkey" foreign key (id) references auth.users(id) on delete cascade;

alter table "public"."public_profiles"
  add constraint "public_profiles_user_id_fkey" foreign key (user_id) references auth.users(id) on delete cascade;

alter table "public"."tasks"
  add constraint "tasks_goal_id_fkey" foreign key (goal_id) references public.goals(id) on delete cascade;

alter table "public"."tasks"
  add constraint "tasks_user_id_fkey" foreign key (user_id) references auth.users(id) on delete cascade;

alter table "public"."treat_moment_reactions"
  add constraint "treat_moment_reactions_user_id_fkey" foreign key (user_id) references auth.users(id) on delete cascade;

alter table "public"."treat_moments"
  add constraint "treat_moments_goal_id_fkey" foreign key (goal_id) references public.goals(id) on delete cascade;

alter table "public"."treat_moments"
  add constraint "treat_moments_location_id_fkey" foreign key (location_id) references public.campus_locations(id) on delete cascade;

alter table "public"."moment_encouragements"
  add constraint "moment_encouragements_moment_id_fkey" foreign key (moment_id) references public.treat_moments(id) on delete cascade;

alter table "public"."notifications"
  add constraint "notifications_moment_id_fkey" foreign key (moment_id) references public.treat_moments(id) on delete cascade;

alter table "public"."treat_moment_reactions"
  add constraint "treat_moment_reactions_moment_id_fkey" foreign key (moment_id) references public.treat_moments(id) on delete cascade;

alter table "public"."treat_moments"
  add constraint "treat_moments_user_id_fkey" foreign key (user_id) references auth.users(id) on delete cascade;

create index campus_checkins_location_id_idx on public.campus_checkins using btree (location_id);

create index campus_checkins_user_id_idx on public.campus_checkins using btree (user_id);

create index friendships_addressee_idx on public.friendships using btree (addressee_id);

create index friendships_requester_idx on public.friendships using btree (requester_id);

create index moment_encouragements_moment_idx on public.moment_encouragements using btree (moment_id);

create index moment_encouragements_sender_idx on public.moment_encouragements using btree (sender_id);

create index notifications_unread_idx on public.notifications using btree (user_id, is_read);

create index notifications_user_idx on public.notifications using btree (user_id, created_at desc);

create index treat_moment_reactions_moment_idx on public.treat_moment_reactions using btree (moment_id);

create trigger on_encouragement_notification
  after insert on public.moment_encouragements
  for each row
  execute function public.create_encouragement_notification();

create policy "Users can create their own checkins" on "public"."campus_checkins"
  for insert
  to "authenticated"
  with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Users can delete their own checkins" on "public"."campus_checkins"
  for delete
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id));

create policy "Users can update their own checkins" on "public"."campus_checkins"
  for update
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id))
  with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Users can view their own checkins" on "public"."campus_checkins"
  for select
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id));

create policy "Authenticated users can view campus locations" on "public"."campus_locations"
  for select
  to "authenticated"
  using ((is_active = true));

create policy "Users can accept friend requests" on "public"."friendships"
  for update
  to "authenticated"
  using (((( select auth.uid() as uid) = addressee_id) AND (status = 'pending'::text)))
  with check (((( SELECT auth.uid() AS uid) = addressee_id) AND (status = 'accepted'::text)));

create policy "Users can delete their friendships" on "public"."friendships"
  for delete
  to "authenticated"
  using (((( select auth.uid() as uid) = requester_id) or (( select auth.uid() as uid) = addressee_id)));

create policy "Users can send friend requests" on "public"."friendships"
  for insert
  to "authenticated"
  with check (((( SELECT auth.uid() AS uid) = requester_id) AND (requester_id <> addressee_id) AND (status = 'pending'::text)));

create policy "Users can view their friendships" on "public"."friendships"
  for select
  to "authenticated"
  using (((( select auth.uid() as uid) = requester_id) or (( select auth.uid() as uid) = addressee_id)));

create policy "Users can create their own goals" on "public"."goals"
  for insert
  to "authenticated"
  with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Users can delete their own goals" on "public"."goals"
  for delete
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id));

create policy "Users can update their own goals" on "public"."goals"
  for update
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id))
  with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Users can view their own goals" on "public"."goals"
  for select
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id));

create policy "Friends can send encouragements" on "public"."moment_encouragements"
  for insert
  to "authenticated"
  with check (((sender_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM public.treat_moments tm
  WHERE ((tm.id = moment_encouragements.moment_id) AND (tm.user_id <> ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
           FROM public.friendships f
          WHERE
            ((f.status = 'accepted'::text) AND (((f.requester_id = ( SELECT auth.uid() AS uid)) AND (f.addressee_id = tm.user_id)) OR ((f.addressee_id = ( SELECT auth.uid() AS
            uid)) AND (f.requester_id = tm.user_id)))))))))));

create policy "Users can delete their own encouragements" on "public"."moment_encouragements"
  for delete
  to "authenticated"
  using ((sender_id = ( select auth.uid() as uid)));

create policy "Users can view relevant encouragements" on "public"."moment_encouragements"
  for select
  to "authenticated"
  using (((sender_id = ( select auth.uid() as uid)) or (exists ( select 1
   from public.treat_moments tm
  where ((tm.id = moment_encouragements.moment_id) AND (tm.user_id = ( select auth.uid() as uid)))))));

create policy "Users can delete their notifications" on "public"."notifications"
  for delete
  to "authenticated"
  using ((user_id = ( select auth.uid() as uid)));

create policy "Users can update their notifications" on "public"."notifications"
  for update
  to "authenticated"
  using ((user_id = ( select auth.uid() as uid)))
  with check ((user_id = ( SELECT auth.uid() AS uid)));

create policy "Users can view their notifications" on "public"."notifications"
  for select
  to "authenticated"
  using ((user_id = ( select auth.uid() as uid)));

create policy "Users can create their own profile" on "public"."profiles"
  for insert
  to "authenticated"
  with check ((( SELECT auth.uid() AS uid) = id));

create policy "Users can update their own profile" on "public"."profiles"
  for update
  to "authenticated"
  using ((( select auth.uid() as uid) = id))
  with check ((( SELECT auth.uid() AS uid) = id));

create policy "Users can view their own profile" on "public"."profiles"
  for select
  to "authenticated"
  using ((( select auth.uid() as uid) = id));

create policy "Authenticated users can view public profiles" on "public"."public_profiles"
  for select
  to "authenticated"
  using (true);

create policy "Users can create their own public profile" on "public"."public_profiles"
  for insert
  to "authenticated"
  with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Users can update their own public profile" on "public"."public_profiles"
  for update
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id))
  with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Users can create their own tasks" on "public"."tasks"
  for insert
  to "authenticated"
  with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Users can delete their own tasks" on "public"."tasks"
  for delete
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id));

create policy "Users can update their own tasks" on "public"."tasks"
  for update
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id))
  with check ((( SELECT auth.uid() AS uid) = user_id));

create policy "Users can view their own tasks" on "public"."tasks"
  for select
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id));

create policy "Authenticated users can view reactions" on "public"."treat_moment_reactions"
  for select
  to "authenticated"
  using (true);

create policy "Users can create their own reactions" on "public"."treat_moment_reactions"
  for insert
  to "authenticated"
  with check (((( SELECT auth.uid() AS uid) = user_id) AND (reaction = ANY (ARRAY['👏'::text, '🔥'::text, '💪'::text, '🎯'::text, '🎉'::text])) AND (EXISTS ( SELECT 1
   FROM public.treat_moments tm
  WHERE (tm.id = treat_moment_reactions.moment_id)))));

create policy "Users can delete their own reactions" on "public"."treat_moment_reactions"
  for delete
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id));

create policy "Users can update their own reactions" on "public"."treat_moment_reactions"
  for update
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id))
  with check (((( SELECT auth.uid() AS uid) = user_id) AND (reaction = ANY (ARRAY['👏'::text, '🔥'::text, '💪'::text, '🎯'::text, '🎉'::text]))));

create policy "Authenticated users can view treat moments" on "public"."treat_moments"
  for select
  to "authenticated"
  using (true);

create policy "Users can create earned treat moments" on "public"."treat_moments"
  for insert
  to "authenticated"
  with check (((( SELECT auth.uid() AS uid) = user_id) AND (EXISTS ( SELECT 1
   FROM public.goals g
  WHERE ((g.id = treat_moments.goal_id) AND (g.user_id = ( SELECT auth.uid() AS uid)) AND (g.treat_earned_at IS NOT NULL))))));

create policy "Users can delete their own treat moments" on "public"."treat_moments"
  for delete
  to "authenticated"
  using ((( select auth.uid() as uid) = user_id));

revoke all on function "public"."create_encouragement_notification"() from public;

grant execute on function "public"."create_encouragement_notification"() to "anon", "authenticated", "postgres", "service_role";

revoke all on function "public"."end_campus_checkin"() from public;

grant execute on function "public"."end_campus_checkin"() to "anon", "authenticated", "postgres", "service_role";

revoke all on function "public"."get_campus_activity"() from public;

grant execute on function "public"."get_campus_activity"() to "anon", "authenticated", "postgres", "service_role";

revoke all on function "public"."set_campus_checkin"(uuid) from public;

grant execute on function "public"."set_campus_checkin"(uuid) to "anon", "authenticated", "postgres", "service_role";

revoke all on function "public"."set_task_completion"(uuid, boolean) from public;

grant execute on function "public"."set_task_completion"(uuid, boolean) to "anon", "authenticated", "postgres", "service_role";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."campus_checkins" to "anon", "authenticated", "postgres", "service_role";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."campus_locations" to "anon", "authenticated", "postgres", "service_role";

revoke all ("status") on table "public"."friendships" from "authenticated";

grant update ("status") on table "public"."friendships" to "authenticated";

revoke all ("updated_at") on table "public"."friendships" from "authenticated";

grant update ("updated_at") on table "public"."friendships" to "authenticated";

revoke all on table "public"."friendships" from "authenticated";

grant delete, insert, select on table "public"."friendships" to "authenticated";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."friendships" to "postgres", "service_role";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."goals" to "anon", "authenticated", "postgres", "service_role";

revoke all on table "public"."moment_encouragements" from "authenticated";

grant delete, insert, select on table "public"."moment_encouragements" to "authenticated";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."moment_encouragements" to "postgres", "service_role";

revoke all ("is_read") on table "public"."notifications" from "authenticated";

grant update ("is_read") on table "public"."notifications" to "authenticated";

revoke all on table "public"."notifications" from "authenticated";

grant delete, select on table "public"."notifications" to "authenticated";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."notifications" to "postgres", "service_role";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."profiles" to "anon", "authenticated", "postgres", "service_role";

revoke all on table "public"."public_profiles" from "authenticated";

grant insert, select, update on table "public"."public_profiles" to "authenticated";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."public_profiles" to "postgres", "service_role";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."tasks" to "anon", "authenticated", "postgres", "service_role";

revoke all on table "public"."treat_moment_reactions" from "authenticated";

grant delete, insert, select, update on table "public"."treat_moment_reactions" to "authenticated";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."treat_moment_reactions" to "postgres", "service_role";

grant delete, insert, maintain, references, select, trigger, truncate, update on table "public"."treat_moments" to "anon", "authenticated", "postgres", "service_role";

alter default privileges for role "postgres" in schema "public" grant select, update, usage on sequences to "anon";

alter default privileges for role "postgres" in schema "public" grant select, update, usage on sequences to "authenticated";

alter default privileges for role "postgres" in schema "public" grant select, update, usage on sequences to "service_role";

alter default privileges for role "postgres" in schema "public" grant execute on FUNCTIONS to "anon";

alter default privileges for role "postgres" in schema "public" grant execute on FUNCTIONS to "authenticated";

alter default privileges for role "postgres" in schema "public" grant execute on FUNCTIONS to "service_role";

alter default privileges for role "postgres" in schema "public" grant delete, insert, maintain, references, select, trigger, truncate, update on tables to "anon";

alter default privileges for role "postgres" in schema "public" grant delete, insert, maintain, references, select, trigger, truncate, update on tables to "authenticated";

alter default privileges for role "postgres" in schema "public" grant delete, insert, maintain, references, select, trigger, truncate, update on tables to "service_role";

