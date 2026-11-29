// Supabase Edge Function "notify"
// Dipanggil setiap menit oleh cron (lihat supabase/push.sql).
// Mengirim notifikasi push ke HP/laptop yang sudah menyalakan notifikasi di Farhan Disiplin.

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.com",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

type Msg = { key: string; title: string; body: string; tag?: string };
type Local = { date: string; hm: string; wd: number };

// Waktu sekarang di zona waktu pengguna (default Asia/Jakarta).
function localNow(tz: string): Local {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short",
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const hh = g("hour") === "24" ? "00" : g("hour");
  return {
    date: `${g("year")}-${g("month")}-${g("day")}`,
    hm: `${hh}:${g("minute")}`,
    wd: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(g("weekday")),
  };
}
const toMin = (s: string) => { const [h, m] = String(s || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const addDays = (k: string, n: number) => { const d = new Date(k + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// Notifikasi terjadwal berdasarkan data aplikasi (tabel states).
// deno-lint-ignore no-explicit-any
function scheduled(state: any, L: Local): Msg[] {
  const out: Msg[] = [];
  const n = state?.settings?.notif ?? {};
  const on = (k: string) => n[k] !== false;
  const now = toMin(L.hm), t = L.date;

  if (on("tidur")) {
    const bed = toMin(state?.settings?.bedTime ?? "23:00");
    if (now === (bed - 30 + 1440) % 1440) out.push({ key: `tidur30:${t}`, title: "30 menit lagi jam tidur", body: "Mulai stop layar dan siap-siap istirahat." });
    if (now === bed) out.push({ key: `tidur:${t}`, title: "Waktunya tidur", body: "Simpan pekerjaanmu. Besok lanjut lagi." });
  }
  if (on("tugas")) {
    for (const x of state?.tasks ?? []) {
      if (x.done) continue;
      if (L.hm === "19:00" && x.due === addDays(t, 1)) out.push({ key: `dl1:${x.id}:${t}`, title: "Deadline besok", body: x.title });
      if (L.hm === "07:00" && x.due === t) out.push({ key: `dl0:${x.id}:${t}`, title: "Deadline hari ini", body: x.title });
    }
  }
  if (on("jadwal")) {
    for (const it of state?.schedule?.[L.wd] ?? []) {
      if ((toMin(it.time) - 5 + 1440) % 1440 === now) out.push({ key: `jd:${t}:${it.time}:${it.act}`, title: `5 menit lagi: ${it.act}`, body: `Jadwal jam ${it.time}` });
    }
  }
  if (on("uang") && L.hm === "20:00" && !((state?.savings?.[t] ?? 0) > 0)) {
    out.push({ key: `nabung:${t}`, title: "Hari ini belum nabung", body: "Rp10.000 juga sudah bagus. Buka Farhan Disiplin untuk setor." });
  }
  if (on("satpam")) {
    if (L.hm === "21:00") {
      const sc = state?.satpam?.scores?.[t] ?? 0;
      // deno-lint-ignore no-explicit-any
      const od = (state?.tasks ?? []).some((x: any) => !x.done && x.due < t);
      const pass = sc >= 60 && !od;
      out.push({ key: `lap:${t}`, title: `Laporan satpam: ${pass ? "LULUS" : "GAGAL"}`, body: `Skor hari ini ${sc}/100.${od ? " Ada tugas lewat deadline." : ""}` });
    }
    const notice = state?.satpam?.notice ?? [];
    if (L.hm === "07:30" && notice.length) out.push({ key: `hk:${t}`, title: "Satpam mencatat pelanggaran", body: String(notice[notice.length - 1]) });
  }
  return out;
}

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  // Hanya cron (yang tahu CRON_SECRET) yang boleh memanggil fungsi ini.
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) return json({ error: "forbidden" }, 403);

  // Bersihkan catatan lama supaya tabel tidak membengkak.
  await sb.from("notif_log").delete().lt("sent_at", new Date(Date.now() - 3 * 864e5).toISOString());

  const { data: subs, error: e1 } = await sb.from("push_subs").select("endpoint,user_id,subscription,tz");
  if (e1) return json({ error: e1.message }, 500);
  if (!subs?.length) return json({ sent: 0 });

  // deno-lint-ignore no-explicit-any
  const byUser = new Map<string, any[]>();
  for (const s of subs) { if (!byUser.has(s.user_id)) byUser.set(s.user_id, []); byUser.get(s.user_id)!.push(s); }
  const ids = [...byUser.keys()];

  const msgs = new Map<string, Msg[]>();
  const add = (uid: string, m: Msg) => { if (!msgs.has(uid)) msgs.set(uid, []); msgs.get(uid)!.push(m); };

  // 1) Timer (Pomodoro dan tes) yang sudah jatuh tempo.
  const { data: timers } = await sb.from("push_timers").select("id,user_id,title,body,tag")
    .eq("sent", false).lte("fire_at", new Date().toISOString()).in("user_id", ids);
  for (const t of timers ?? []) add(t.user_id, { key: `timer:${t.id}`, title: t.title, body: t.body, tag: t.tag ?? undefined });
  if (timers?.length) await sb.from("push_timers").update({ sent: true }).in("id", timers.map((t) => t.id));

  // 2) Pengingat terjadwal dari data aplikasi.
  const { data: states } = await sb.from("states").select("user_id,state").in("user_id", ids);
  for (const st of states ?? []) {
    const tz = byUser.get(st.user_id)?.[0]?.tz || "Asia/Jakarta";
    for (const m of scheduled(st.state, localNow(tz))) add(st.user_id, m);
  }

  // 3) Kirim. notif_log mencegah notifikasi yang sama terkirim dua kali.
  let sent = 0;
  for (const [uid, list] of msgs) {
    for (const m of list) {
      if (!m.key.startsWith("timer:")) {
        const { error } = await sb.from("notif_log").insert({ user_id: uid, key: m.key });
        if (error) continue; // sudah pernah dikirim
      }
      for (const s of byUser.get(uid) ?? []) {
        try {
          await webpush.sendNotification(s.subscription, JSON.stringify({ title: m.title, body: m.body, tag: m.tag ?? m.key, url: "/" }), { TTL: 3600 });
          sent++;
        } catch (err) {
          // deno-lint-ignore no-explicit-any
          const code = (err as any)?.statusCode;
          if (code === 404 || code === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint); // langganan sudah tidak berlaku
          else console.error("push gagal", code, (err as any)?.body ?? err);
        }
      }
    }
  }
  return json({ sent });
});
