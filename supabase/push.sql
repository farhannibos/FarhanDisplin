-- Notifikasi Farhan Disiplin. Jalankan SETELAH supabase.sql.
-- Sebelum Run: ganti GANTI_DENGAN_CRON_SECRET (paling bawah) dengan CRON_SECRET kamu.

-- 1) Perangkat yang menyalakan notifikasi.
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  subscription jsonb not null,
  tz text not null default 'Asia/Jakarta',
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "subs punya sendiri" on public.push_subs;
create policy "subs punya sendiri" on public.push_subs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2) Timer sekali kirim (Pomodoro dan tombol "Kirim tes").
create table if not exists public.push_timers (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  fire_at timestamptz not null,
  kind text not null default 'fokus',
  title text not null,
  body text not null default '',
  tag text,
  sent boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists push_timers_due on public.push_timers (fire_at) where not sent;
alter table public.push_timers enable row level security;
drop policy if exists "timer punya sendiri" on public.push_timers;
create policy "timer punya sendiri" on public.push_timers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3) Catatan notifikasi terkirim (hanya dipakai server, tidak bisa dibaca aplikasi).
create table if not exists public.notif_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.notif_log enable row level security;

grant select, insert, update, delete on public.push_subs, public.push_timers to authenticated;

-- 4) Jalankan fungsi "notify" setiap menit.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule(jobid) from cron.job where jobname = 'fd-notify';
select cron.schedule(
  'fd-notify',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://qtmyhckqyliuuweaciyl.supabase.co/functions/v1/notify',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'GANTI_DENGAN_CRON_SECRET'),
    body := '{}'::jsonb
  );
  $$
);
