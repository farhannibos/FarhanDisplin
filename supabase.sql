-- Jalankan sekali di Supabase: SQL Editor > New query > tempel > Run.
-- Satu baris per pengguna, berisi semua data Farhan Disiplin dalam bentuk JSON.

create table if not exists public.states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

-- Row Level Security: setiap orang hanya bisa membaca dan menulis datanya sendiri.
alter table public.states enable row level security;

drop policy if exists "baca punya sendiri" on public.states;
create policy "baca punya sendiri" on public.states
  for select using (auth.uid() = user_id);

drop policy if exists "tambah punya sendiri" on public.states;
create policy "tambah punya sendiri" on public.states
  for insert with check (auth.uid() = user_id);

drop policy if exists "ubah punya sendiri" on public.states;
create policy "ubah punya sendiri" on public.states
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "hapus punya sendiri" on public.states;
create policy "hapus punya sendiri" on public.states
  for delete using (auth.uid() = user_id);

-- Pastikan pengguna yang sudah login boleh mengakses tabel ini lewat aplikasi
-- (RLS di atas tetap membatasi ke data milik sendiri).
grant select, insert, update, delete on public.states to authenticated;
