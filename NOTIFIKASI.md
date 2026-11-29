# Menyalakan notifikasi Farhan Disiplin

Notifikasi dikirim dari Supabase setiap menit, jadi tetap muncul walaupun web ditutup atau layar HP terkunci.

Cukup lakukan sekali. Waktu: sekitar 15 menit.

## Isi folder

| File | Fungsi |
| --- | --- |
| `supabase/functions/notify/index.ts` | Fungsi pengirim notifikasi (Edge Function) |
| `supabase/push.sql` | Tabel notifikasi + jadwal cron setiap menit |
| `sw.js` | Menampilkan notifikasi di HP/laptop |
| `config.js` | Tempat kunci publik VAPID |

## 1. Buat kunci VAPID

Di terminal VS Code, dari folder proyek:

```bash
npx web-push generate-vapid-keys
```

Hasilnya dua kunci: **Public Key** dan **Private Key**. Simpan keduanya sebentar.

Buat juga satu kata sandi acak untuk cron:

```bash
openssl rand -hex 24
```

Ini **CRON_SECRET** kamu.

> Private Key dan CRON_SECRET itu rahasia. Jangan ditaruh di `config.js` atau di-push ke GitHub.

## 2. Simpan rahasia di Supabase

Supabase → **Edge Functions** → **Secrets** (atau Project Settings → Edge Functions). Tambahkan:

| Name | Value |
| --- | --- |
| `VAPID_PUBLIC_KEY` | Public Key dari langkah 1 |
| `VAPID_PRIVATE_KEY` | Private Key dari langkah 1 |
| `VAPID_SUBJECT` | `mailto:email-kamu@gmail.com` |
| `CRON_SECRET` | hasil `openssl rand -hex 24` |

`SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` sudah otomatis tersedia, tidak perlu ditambahkan.

## 3. Pasang fungsi `notify`

**Cara A, lewat dashboard (paling gampang):**

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Beri nama persis `notify`.
3. Hapus isi contoh, tempel seluruh isi `supabase/functions/notify/index.ts`, lalu **Deploy**.
4. Buka fungsi `notify` → **Details / Settings**, matikan **Verify JWT** (Enforce JWT verification), lalu simpan. Fungsi ini sudah dijaga oleh `CRON_SECRET`.

**Cara B, lewat Supabase CLI:**

```bash
brew install supabase/tap/supabase
supabase login
supabase functions deploy notify --project-ref qtmyhckqyliuuweaciyl --no-verify-jwt
```

## 4. Jalankan `push.sql`

1. Buka `supabase/push.sql` di VS Code.
2. Di bagian paling bawah, ganti `GANTI_DENGAN_CRON_SECRET` dengan CRON_SECRET kamu.
3. Salin semuanya ke Supabase → **SQL Editor** → **Run**.
4. Setelah berhasil, **kembalikan** teks itu jadi `GANTI_DENGAN_CRON_SECRET` sebelum commit, supaya rahasianya tidak masuk GitHub.

Cek cron jalan: SQL Editor →

```sql
select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
```

## 5. Isi kunci publik di `config.js`

```js
vapidPublicKey: "Public Key dari langkah 1"
```

Lalu push:

```bash
git add .
git commit -m "Notifikasi push"
git push
```

## 6. Nyalakan di iPhone

1. Buka alamat Vercel di **Safari** → **Bagikan** → **Tambahkan ke Layar Utama**.
2. Buka Farhan Disiplin dari **ikon FD** di layar utama, lalu masuk ke akunmu.
3. Hari ini → kartu **Notifikasi** → **Nyalakan notifikasi** → **Izinkan**.
4. Ketuk **Kirim tes**, kunci layar, tunggu maksimal 1 menit.

Butuh iOS 16.4 ke atas. Di laptop dan Android, langkah 1 tidak perlu.

## Notifikasi yang dikirim

| Kelompok | Kapan |
| --- | --- |
| Sesi fokus | Saat 25 menit fokus atau istirahat selesai |
| Deadline tugas | H-1 jam 19.00 dan hari H jam 07.00 |
| Jadwal | 5 menit sebelum setiap kegiatan |
| Jam tidur | 30 menit sebelum dan tepat di jam tidur |
| Nabung | Jam 20.00 kalau hari itu belum nabung |
| Laporan satpam | Skor jam 21.00, pelanggaran jam 07.30 |

Setiap kelompok bisa dimatikan di kartu Notifikasi. Cron berjalan per menit, jadi notifikasi bisa telat sampai 1 menit.

## Kalau tes tidak muncul

- **Edge Functions → notify → Logs**: lihat error. `forbidden` berarti CRON_SECRET di `push.sql` dan di Secrets tidak sama.
- **Table Editor → push_subs**: harus ada 1 baris per perangkat yang menyalakan notifikasi.
- **Table Editor → push_timers**: baris tes harus berubah `sent = true`.
- Di iPhone, pastikan web dibuka dari ikon layar utama, bukan dari Safari.
