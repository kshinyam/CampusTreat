/*
==========================================================
CAMPUS TREAT USERNAME HARDENING
==========================================================
*/


/*
  Usernames should be unique regardless of capitalization.

  Example:

  Patriot123
  patriot123

  are considered the same username.
*/

create unique index if not exists
public_profiles_username_lower_unique
on public.public_profiles (
  lower(username)
);


/*
==========================================================
SET MY USERNAME
==========================================================

This function changes both:

  profiles.username
  public_profiles.username

in one database transaction.

The authenticated user can only change their own username.
*/

create or replace function
public.set_my_username(
  p_username text
)

returns text

language plpgsql

security definer

set search_path = ''

as $$

declare

  v_user_id uuid;

  v_username text;

  v_university text;

begin

  v_user_id :=
    auth.uid();


  if v_user_id is null then

    raise exception
      'Authentication required';

  end if;


  v_username :=
    trim(p_username);


  /*
    Basic username validation.
  */

  if
    char_length(v_username) < 3
    or
    char_length(v_username) > 20
  then

    raise exception
      'Username must be between 3 and 20 characters';

  end if;


  if
    v_username !~
      '^[A-Za-z0-9_]+$'
  then

    raise exception
      'Username can only contain letters, numbers, and underscores';

  end if;


  /*
    Get university from private profile.
  */

  select
    p.university

  into
    v_university

  from public.profiles p

  where p.id =
    v_user_id;


  if v_university is null then

    v_university :=
      'George Mason University';

  end if;


  /*
    Update private profile.
  */

  update public.profiles

  set
    username =
      v_username

  where id =
    v_user_id;


  if not found then

    raise exception
      'Private profile does not exist';

  end if;


  /*
    Create/update public social identity.

    The unique LOWER(username) index
    protects against duplicate usernames.
  */

  insert into public.public_profiles (
    user_id,
    username,
    university,
    updated_at
  )

  values (
    v_user_id,
    v_username,
    v_university,
    now()
  )

  on conflict (user_id)

  do update set

    username =
      excluded.username,

    university =
      excluded.university,

    updated_at =
      now();


  return
    v_username;


exception

  when unique_violation then

    raise exception
      'Username is already taken'

      using errcode =
        '23505';

end;

$$;


revoke all
on function
public.set_my_username(text)
from public;


grant execute
on function
public.set_my_username(text)
to authenticated;