// Isi dengan data dari Supabase: Project Settings > API (atau Data API).
// Anon key memang aman ditaruh di sini selama Row Level Security aktif (lihat supabase.sql).
// JANGAN pernah menaruh service_role key di file ini.
window.FD_CONFIG = {
    supabaseUrl: "https://qtmyhckqyliuuweaciyl.supabase.co", // contoh: "https://abcd1234.supabase.co"
    supabaseAnonKey: "sb_publishable_zPSCeGk8RqavdGQy-soP_Q_uodbRMw-", // anon / publishable key
    vapidPublicKey: "" // Public Key dari `npx web-push generate-vapid-keys` (lihat NOTIFIKASI.md)
};
