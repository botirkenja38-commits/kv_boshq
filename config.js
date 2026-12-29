// ============================================
// CONFIG.JS — UMUMIY KONFIGURATSIYA
// Tez ishlash uchun optimallashtirilgan
// ============================================

const SUPABASE_URL = "https://vbmnkzhzuylgfwixdhsq.supabase.co";
const SUPABASE_KEY = "sb_publishable_yvV2TiPaM0US5yaN9Iqmqg_4L35KgzB";

// Supabase client — fetch sozlamalari bilan
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false },
  global: {
    fetch: (url, options = {}) => {
      return fetch(url, { ...options, cache: 'no-store' });
    }
  }
});

// ============================================
// SESSIYA
// ============================================

function sessiyaTekshir() {
  const user = localStorage.getItem('foydalanuvchi');
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  return JSON.parse(user);
}

// ============================================
// FORMATLASH (tez, keshsiz)
// ============================================

function pulFmt(n) {
  return Number(n || 0).toLocaleString('uz-UZ') + " so'm";
}

function sanaFmt(s) {
  if (!s) return '—';
  const d = new Date(s);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
}

// ============================================
// KV ID BILAN ISHLASH
// ============================================

function kvIdOlish() {
  const params = new URLSearchParams(window.location.search);
  let id = params.get('id') || localStorage.getItem('tanlanganKvId');
  if (id) localStorage.setItem('tanlanganKvId', id);
  return id;
}

function kvHavola(sahifa) {
  const id = kvIdOlish();
  return id ? `${sahifa}.html?id=${id}` : `${sahifa}.html`;
}

function navYangila() {
  const id = kvIdOlish();
  const idStr = id ? `?id=${id}` : '';

  const navMap = {
    navIjarachi: `ijarachi.html${idStr}`,
    navXarajat: `xarajat.html${idStr}`,
    navHisobot: `hisobot.html${idStr}`,
    navNavbatchi: `navbatchi.html${idStr}`,
    navSms: `sms.html${idStr}`
  };

  for (const [elId, href] of Object.entries(navMap)) {
    const el = document.getElementById(elId);
    if (el) el.href = href;
  }

  const back = document.getElementById('backLink');
  if (back) back.href = 'index.html';
}

// ============================================
// TEZ MA'LUMOT YUKLASH (KESH + PARALLEL)
// ============================================

// Xotira keshi (sahifa ochiq bo'lganda)
const _cache = new Map();
const CACHE_TTL = 30000; // 30 soniya

function keshlash(kalit, data) {
  _cache.set(kalit, { data, vaqt: Date.now() });
}

function keshdan(kalit) {
  const item = _cache.get(kalit);
  if (!item) return null;
  if (Date.now() - item.vaqt > CACHE_TTL) {
    _cache.delete(kalit);
    return null;
  }
  return item.data;
}

// Qayta urinish (retry) bilan so'rov
async function sorov(fn, urinish = 2) {
  for (let i = 0; i < urinish; i++) {
    try {
      const res = await fn();
      if (res.error) throw res.error;
      return res.data;
    } catch (e) {
      if (i === urinish - 1) throw e;
      await new Promise(r => setTimeout(r, 300));
    }
  }
}

// ============================================
// ASOSIY YUKLASH FUNKSIYALARI (PARALLEL)
// ============================================

// KV lar + ijarachilar + to'lovlar — bir vaqtda
async function yuklaKvBolimi(kvId) {
  const kalit = `kvbolim_${kvId || 'all'}`;
  const kesh = keshdan(kalit);
  if (kesh) return kesh;

  const [kvRes, ijRes, tolovRes] = await Promise.all([
    kvId
      ? supabaseClient.from('kv').select('id, nomi, sigimi').eq('id', kvId).single()
      : supabaseClient.from('kv').select('id, nomi, sigimi').order('id'),
    supabaseClient.from('ijarachi')
      .select('id, id_kv, ismi, nomer, telegram, oylik_tolov, kelgan_kun, hona, karavat, profil_rasm'),
    supabaseClient.from('tolov_tarixi').select('ijarachi_id, summa')
  ]);

  const natija = {
    kv: kvId ? (kvRes.data ? [kvRes.data] : []) : (kvRes.data || []),
    ijarachi: ijRes.data || [],
    tolov: tolovRes.data || []
  };

  keshlash(kalit, natija);
  return natija;
}

// Bitta ijarachi to'lovlari
async function yuklaIjarachiTolov(ijarachiId) {
  const kalit = `ijtolov_${ijarachiId}`;
  const kesh = keshdan(kalit);
  if (kesh) return kesh;

  const data = await sorov(() =>
    supabaseClient.from('tolov_tarixi')
      .select('id, summa, izoh, sana')
      .eq('ijarachi_id', ijarachiId)
      .order('sana', { ascending: false })
  );

  keshlash(kalit, data || []);
  return data || [];
}

// Xarajatlar (oxirgi 10)
async function yuklaXarajat(kvId) {
  const kalit = `xarajat_${kvId}`;
  const kesh = keshdan(kalit);
  if (kesh) return kesh;

  const data = await sorov(() =>
    supabaseClient.from('xarajat')
      .select('id, kategoriya, summa, izoh, sana')
      .eq('id_kv', kvId)
      .order('sana', { ascending: false })
      .limit(10)
  );

  keshlash(kalit, data || []);
  return data || [];
}

// Navbatchi: ijarachilar + vazifalar + tarix — parallel
async function yuklaNavbatchi(kvId) {
  const kalit = `navbatchi_${kvId}`;
  const kesh = keshdan(kalit);
  if (kesh) return kesh;

  const [ijRes, vazRes, tarRes] = await Promise.all([
    supabaseClient.from('ijarachi')
      .select('id, ismi, nomer, telegram')
      .eq('id_kv', kvId)
      .order('ismi'),
    supabaseClient.from('vazifalar')
      .select('id, nomi, tavsif, sms_matn')
      .eq('id_kv', kvId)
      .order('id'),
    supabaseClient.from('navbatchi_tarix')
      .select('id, ijarachi_id, vazifa_id, holat, sana')
      .order('sana', { ascending: false })
  ]);

  const natija = {
    ijarachi: ijRes.data || [],
    vazifa: vazRes.data || [],
    tarix: tarRes.data || []
  };

  keshlash(kalit, natija);
  return natija;
}

// SMS shablonlari
async function yuklaSmsShablon(kvId) {
  const kalit = `sms_${kvId}`;
  const kesh = keshdan(kalit);
  if (kesh) return kesh;

  const data = await sorov(() =>
    supabaseClient.from('sms_shablonlar')
      .select('id, tur, nomi, matn')
      .eq('id_kv', kvId)
      .order('id')
  );

  keshlash(kalit, data || []);
  return data || [];
}

// ============================================
// KESHNI TOZALASH (ma'lumot o'zgarganda)
// ============================================

function keshTozala(kalit) {
  if (kalit) _cache.delete(kalit);
  else _cache.clear();
}

// ============================================
// HISOBLASH (tez, xotirada)
// ============================================

function hisoblaOylar(kelganSana, bugun) {
  const kelgan = new Date(kelganSana); kelgan.setHours(0,0,0,0);
  const b = new Date(bugun); b.setHours(0,0,0,0);
  if (b < kelgan) return 0;
  let oy = (b.getFullYear() - kelgan.getFullYear()) * 12 + (b.getMonth() - kelgan.getMonth());
  if (b.getDate() >= kelgan.getDate()) oy += 1;
  return oy > 0 ? oy : 0;
}

function ijarachiHolati(ij, tolovlar) {
  const bugun = new Date(); bugun.setHours(0,0,0,0);
  const kelganOylar = hisoblaOylar(ij.kelgan_kun, bugun);
  const kerak = kelganOylar * Number(ij.oylik_tolov || 0);
  const tolangan = tolovlar
    .filter(t => String(t.ijarachi_id) === String(ij.id))
    .reduce((s, t) => s + Number(t.summa || 0), 0);

  if (tolangan > kerak) {
    return { rang: 'yashil', holat: 'oldindan', qarz: 0, oldindan: tolangan - kerak };
  }
  if (tolangan < kerak) {
    return { rang: 'qizil', holat: 'qarzdor', qarz: kerak - tolangan, oldindan: 0 };
  }

  const kelganKun = new Date(ij.kelgan_kun).getDate();
  let tolovSanasi = new Date(bugun.getFullYear(), bugun.getMonth(), kelganKun);
  if (bugun > tolovSanasi) {
    tolovSanasi = new Date(bugun.getFullYear(), bugun.getMonth() + 1, kelganKun);
  }
  const farqKun = Math.ceil((tolovSanasi - bugun) / 86400000);
  if (farqKun <= 5) {
    return { rang: 'sariq', holat: 'yaqin', qarz: 0, oldindan: 0, farqKun };
  }
  return { rang: 'yashil', holat: 'yaxshi', qarz: 0, oldindan: 0 };
}

// ============================================
// PWA SERVICE WORKER
// ============================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('SW:', reg.scope))
      .catch(err => console.log('SW xato:', err));
  });
}
// Hisobot uchun: ijarachilar + barcha xarajatlar
async function yuklaKvBolimiHisobot(kvId) {
  const kalit = `hisobot_${kvId}`;
  const kesh = keshdan(kalit);
  if (kesh) return kesh;

  const [ijRes, xarRes] = await Promise.all([
    supabaseClient.from('ijarachi')
      .select('id, ismi')
      .eq('id_kv', kvId)
      .order('ismi'),
    supabaseClient.from('xarajat')
      .select('summa, sana')
      .eq('id_kv', kvId)
  ]);

  const natija = {
    ijarachi: ijRes.data || [],
    xarajat: xarRes.data || []
  };

  keshlash(kalit, natija);
  return natija;
}