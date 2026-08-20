/*
==========================================================
CAMPUS TREAT REALTIME
==========================================================

We intentionally broadcast small "refresh" events instead
of sending private database rows to every connected user.

Two private topics are used:

campus:GMU_FAIRFAX
user:<uuid>:notifications
*/


/*
==========================================================
REALTIME AUTHORIZATION
==========================================================
*/

drop policy if exists
"Campus TREAT authenticated realtime"
on realtime.messages;


create policy
"Campus TREAT authenticated realtime"

on realtime.messages

for select

to authenticated

using (

  realtime.messages.extension =
    'broadcast'

  and

  (
    /*
      Every authenticated Campus TREAT user
      may receive generic GMU campus refresh
      events.

      The payload contains no user IDs,
      locations, captions, messages, etc.
    */

    realtime.topic() =
      'campus:GMU_FAIRFAX'

    or

    /*
      Notification topics are user-specific.

      A user may only subscribe to:

      user:<their-own-id>:notifications
    */

    realtime.topic() =
      (
        'user:' ||
        (select auth.uid())::text ||
        ':notifications'
      )
  )
);


/*
==========================================================
GENERIC CAMPUS REFRESH BROADCAST
==========================================================
*/

create or replace function
public.broadcast_campus_treat_refresh()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$

begin

  /*
    Only send generic information.

    We do NOT broadcast NEW or OLD rows because
    some of the underlying tables contain private
    user information.
  */

  perform realtime.send(

    jsonb_build_object(
      'source',
      tg_table_name,

      'operation',
      tg_op
    ),

    'refresh',

    'campus:GMU_FAIRFAX',

    true
  );


  return null;

end;

$$;


revoke all
on function
public.broadcast_campus_treat_refresh()
from public;


/*
==========================================================
CAMPUS CHECK-IN CHANGES
==========================================================
*/

drop trigger if exists
campus_checkins_realtime_refresh
on public.campus_checkins;


create trigger
campus_checkins_realtime_refresh

after insert
or update
or delete

on public.campus_checkins

for each row

execute function
public.broadcast_campus_treat_refresh();


/*
==========================================================
CAMPUS LOCATION CHANGES
==========================================================
*/

drop trigger if exists
campus_locations_realtime_refresh
on public.campus_locations;


create trigger
campus_locations_realtime_refresh

after insert
or update
or delete

on public.campus_locations

for each row

execute function
public.broadcast_campus_treat_refresh();


/*
==========================================================
TREAT MOMENT CHANGES
==========================================================
*/

drop trigger if exists
treat_moments_realtime_refresh
on public.treat_moments;


create trigger
treat_moments_realtime_refresh

after insert
or update
or delete

on public.treat_moments

for each row

execute function
public.broadcast_campus_treat_refresh();


/*
==========================================================
REACTION CHANGES
==========================================================
*/

drop trigger if exists
treat_reactions_realtime_refresh
on public.treat_moment_reactions;


create trigger
treat_reactions_realtime_refresh

after insert
or update
or delete

on public.treat_moment_reactions

for each row

execute function
public.broadcast_campus_treat_refresh();


/*
==========================================================
ENCOURAGEMENT CHANGES
==========================================================
*/

drop trigger if exists
encouragements_realtime_refresh
on public.moment_encouragements;


create trigger
encouragements_realtime_refresh

after insert
or update
or delete

on public.moment_encouragements

for each row

execute function
public.broadcast_campus_treat_refresh();


/*
==========================================================
FRIENDSHIP CHANGES
==========================================================
*/

drop trigger if exists
friendships_realtime_refresh
on public.friendships;


create trigger
friendships_realtime_refresh

after insert
or update
or delete

on public.friendships

for each row

execute function
public.broadcast_campus_treat_refresh();


/*
==========================================================
PUBLIC PROFILE CHANGES
==========================================================
*/

drop trigger if exists
public_profiles_realtime_refresh
on public.public_profiles;


create trigger
public_profiles_realtime_refresh

after insert
or update
or delete

on public.public_profiles

for each row

execute function
public.broadcast_campus_treat_refresh();


/*
==========================================================
USER-SPECIFIC NOTIFICATION BROADCAST
==========================================================
*/

create or replace function
public.broadcast_notification_refresh()

returns trigger

language plpgsql

security definer

set search_path = ''

as $$

declare

  v_user_id uuid;

  v_notification_id uuid;

begin

  if tg_op = 'DELETE' then

    v_user_id :=
      old.user_id;

    v_notification_id :=
      old.id;

  else

    v_user_id :=
      new.user_id;

    v_notification_id :=
      new.id;

  end if;


  /*
    The message is sent only to the
    notification owner's private topic.

    The actual notification message is not
    included in the broadcast payload.
  */

  perform realtime.send(

    jsonb_build_object(
      'notification_id',
      v_notification_id,

      'operation',
      tg_op
    ),

    'refresh',

    (
      'user:' ||
      v_user_id::text ||
      ':notifications'
    ),

    true
  );


  return null;

end;

$$;


revoke all
on function
public.broadcast_notification_refresh()
from public;


drop trigger if exists
notifications_realtime_refresh
on public.notifications;


create trigger
notifications_realtime_refresh

after insert
or update
or delete

on public.notifications

for each row

execute function
public.broadcast_notification_refresh();