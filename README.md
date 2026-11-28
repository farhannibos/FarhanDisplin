# Farhan Disiplin

Web pribadi untuk disiplin harian: tugas kuliah, belajar (Pomodoro + roadmap), jurnal trading, keuangan dan tabungan, tidur, jadwal, plus "satpam" yang memberi skor, hukuman, dan laporan harian.

Dibuat dengan HTML, CSS, dan JavaScript biasa (tanpa build), data disimpan di Supabase, dan di-deploy di Vercel. Bisa dipasang di HP sebagai aplikasi (PWA).

## Isi repo

| File | Fungsi |
| --- | --- |
| `index.html` | Seluruh aplikasi |
| `config.js` | URL dan anon key Supabase kamu |
| `supabase.sql` | Tabel dan aturan keamanan (RLS) |
| `manifest.json`, `sw.js`, `icon/` | Supaya bisa di-install di HP dengan logo FD |

## Cara pasang

### 1. Supabase

1. Buat proyek baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor**, tempel isi `supabase.sql`, lalu klik **Run**.
3. Buka **Project Settings > API**, lalu salin **Project URL** dan **anon / publishable key**.
4. Tempel keduanya ke `config.js`.

> Anon key aman ditaruh di frontend selama RLS aktif. Jangan pernah memakai `service_role` key di sini.

### 2. Vercel

1. Push repo ini ke GitHub.
2. Di [vercel.com](https://vercel.com), pilih **Add New > Project**, lalu import repo ini.
3. Framework Preset: **Other**. Build command dan output directory dikosongkan, lalu klik **Deploy**.
4. Salin alamat web dari Vercel, misalnya `https://farhan-disiplin.vercel.app`.

### 3. Sambungkan login

Di Supabase, buka **Authentication > URL Configuration**:

- **Site URL**: alamat Vercel kamu
- **Redirect URLs**: tambahkan alamat Vercel kamu (dan `http://localhost:3000` kalau mau tes lokal)

Login memakai link ajaib lewat email, jadi tidak perlu password.

### 4. Pasang di HP

- **iPhone**: buka web di Safari, ketuk **Bagikan**, lalu **Tambahkan ke Layar Utama**.
- **Android**: buka di Chrome, ketuk menu titik tiga, lalu **Instal aplikasi** atau **Tambahkan ke layar utama**.

Logo FD akan muncul di layar HP dan web terbuka layar penuh seperti aplikasi.

## Update

Setiap `git push` ke branch utama, Vercel otomatis men-deploy versi terbaru.

## Tes lokal

```bash
npx serve .
```

Lalu buka `http://localhost:3000`.

Tanpa `config.js` yang diisi, aplikasi tetap jalan dan menyimpan data di browser saja.
