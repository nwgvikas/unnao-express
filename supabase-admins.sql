-- Create `admins` table (Supabase)
-- Run this in Supabase SQL editor (Database > SQL Editor).

create table if not exists public.admins (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  display_name text,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Allow a logged-in user to read ONLY their own admin row (if it exists).
create policy "admins_select_own"
on public.admins
for select
to authenticated
using (id = auth.uid());

-- Optional: for development, you can insert admins via SQL/seed.
-- Example insert (after you know the user's UUID):
-- insert into public.admins (id, email, display_name)
-- values ('PUT_AUTH_USER_UUID_HERE', 'admin@example.com', 'Admin');

