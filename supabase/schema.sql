create type public.user_role as enum ('employee','kitchen');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'employee'
);

create table public.bookings (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  meal_date date not null,
  is_coming boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, meal_date)
);

create table public.day_actuals (
  meal_date date primary key,
  served_count int not null check (served_count >= 0),
  updated_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();
create trigger actuals_touch before update on public.day_actuals
  for each row execute function public.touch_updated_at();

-- The two dates that can be edited right now, in India time
create function public.open_dates() returns setof date
language sql stable set search_path = '' as $$
  select s.first_day + g.n
  from (select case
          when (now() at time zone 'Asia/Kolkata')::time < time '07:00'
          then (now() at time zone 'Asia/Kolkata')::date
          else (now() at time zone 'Asia/Kolkata')::date + 1
        end as first_day) s,
       generate_series(0, 1) as g(n);
$$;

create function public.is_kitchen() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'kitchen');
$$;

create function public.day_summary(p_date date)
returns table (coming int, not_coming int, no_reply int)
language sql stable set search_path = '' as $$
  select count(*) filter (where b.is_coming)::int,
         count(*) filter (where not b.is_coming)::int,
         count(*) filter (where b.user_id is null)::int
  from public.profiles p
  left join public.bookings b on b.user_id = p.id and b.meal_date = p_date
  where p.role = 'employee';
$$;

alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.day_actuals enable row level security;

grant select on public.profiles to authenticated;
grant select, insert, update on public.bookings to authenticated;
grant select, insert, update on public.day_actuals to authenticated;

create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_kitchen());
create policy bookings_read on public.bookings for select to authenticated
  using (user_id = auth.uid() or public.is_kitchen());
create policy bookings_add on public.bookings for insert to authenticated
  with check (user_id = auth.uid() and meal_date in (select public.open_dates()));
create policy bookings_change on public.bookings for update to authenticated
  using (user_id = auth.uid() and meal_date in (select public.open_dates()))
  with check (user_id = auth.uid() and meal_date in (select public.open_dates()));
create policy actuals_kitchen on public.day_actuals for all to authenticated
  using (public.is_kitchen()) with check (public.is_kitchen());
