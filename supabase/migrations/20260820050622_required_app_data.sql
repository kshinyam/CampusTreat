/*
==========================================================
CAMPUS TREAT REQUIRED APPLICATION DATA
==========================================================

This migration stores application-level infrastructure
that is required for Campus TREAT to function after a
fresh database setup.

It intentionally uses idempotent INSERT/UPDATE operations
so it is safe against the existing development database.
*/


/*
==========================================================
GMU FAIRFAX CAMPUS LOCATIONS
==========================================================
*/

insert into public.campus_locations (
  campus_code,
  name,
  short_name,
  category,
  latitude,
  longitude,
  is_active
)

values

(
  'GMU_FAIRFAX',
  'Fenwick Library',
  'Fenwick',
  'Library',
  38.8320,
  -77.3071,
  true
),

(
  'GMU_FAIRFAX',
  'Johnson Center',
  'JC',
  'Student Center',
  38.8307,
  -77.3076,
  true
),

(
  'GMU_FAIRFAX',
  'Nguyen Engineering Building',
  'Engineering',
  'Academic',
  38.8279,
  -77.3057,
  true
)

on conflict (
  campus_code,
  name
)

do update set

  short_name =
    excluded.short_name,

  category =
    excluded.category,

  latitude =
    excluded.latitude,

  longitude =
    excluded.longitude,

  is_active =
    excluded.is_active;


/*
==========================================================
TREAT MOMENT STORAGE BUCKET
==========================================================
*/

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)

values (
  'treat-moments',
  'treat-moments',
  false,
  5242880,
  array[
    'image/jpeg'
  ]::text[]
)

on conflict (id)

do update set

  name =
    excluded.name,

  public =
    excluded.public,

  file_size_limit =
    excluded.file_size_limit,

  allowed_mime_types =
    excluded.allowed_mime_types;


/*
==========================================================
TREAT MOMENT STORAGE RLS
==========================================================
*/

drop policy if exists
"Users can upload their own treat photos"
on storage.objects;


create policy
"Users can upload their own treat photos"

on storage.objects

for insert

to authenticated

with check (

  bucket_id =
    'treat-moments'

  and

  (
    storage.foldername(name)
  )[1] =
    (
      select
        auth.uid()::text
    )
);


drop policy if exists
"Authenticated users can view treat photos"
on storage.objects;


create policy
"Authenticated users can view treat photos"

on storage.objects

for select

to authenticated

using (
  bucket_id =
    'treat-moments'
);


drop policy if exists
"Users can delete their own treat photos"
on storage.objects;


create policy
"Users can delete their own treat photos"

on storage.objects

for delete

to authenticated

using (

  bucket_id =
    'treat-moments'

  and

  (
    storage.foldername(name)
  )[1] =
    (
      select
        auth.uid()::text
    )
);