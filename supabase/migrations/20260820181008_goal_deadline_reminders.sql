/*
==========================================================
CAMPUS TREAT GOAL DEADLINE REMINDERS
==========================================================
*/

alter table public.profiles

add column if not exists
deadline_reminders_enabled boolean
not null
default false;


alter table public.profiles

add column if not exists
deadline_reminder_hour integer
not null
default 9;


alter table public.profiles

add column if not exists
deadline_reminder_minute integer
not null
default 0;


/*
==========================================================
VALID REMINDER TIME
==========================================================
*/

alter table public.profiles

drop constraint if exists
profiles_deadline_reminder_hour_check;


alter table public.profiles

add constraint
profiles_deadline_reminder_hour_check

check (
  deadline_reminder_hour
  between 0 and 23
);


alter table public.profiles

drop constraint if exists
profiles_deadline_reminder_minute_check;


alter table public.profiles

add constraint
profiles_deadline_reminder_minute_check

check (
  deadline_reminder_minute
  between 0 and 59
);