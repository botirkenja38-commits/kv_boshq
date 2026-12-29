// ============================================
// 4-SAHIFA: HISOBOT
// ============================================

const kvId = kvIdOlish();
const OYLAR = ["Yanvar","Fevral","Mart","Aprel","May","Iyun","Iyul","Avgust","Sentabr","Oktyabr","Noyabr","Dekabr"];

let ijarachiList = [];
let oylarData = [];

// ---------- DAVR BO'YICHA HISOBLASH ----------

async function davrHisobla(oy, yil, ijIds, xarajatList) {
  const boshi = new Date(yil, oy - 1, 1).toISOString();
  const oxiri = new Date(yil, oy, 1).toISOString();

  let tushum = 0;
  if (ijIds.length) {
    const { data: tolovlar } = await supabaseClient
      .from('tolov_tarixi')
      .select('summa')
      .in('ijarachi_id', ijIds)
      .gte('sana', boshi)
      .lt('sana', oxiri);
    tushum = (tolovlar || []).reduce((s, t) => s + Number(t.summa || 0), 0);
  }

  const xarajat = (xarajatList || [])
    .filter(x => {
      const s = new Date(x.sana);
      return s >= new Date(boshi) && s < new Date(oxiri);
    })
    .reduce((s, x) => s + Number(x.summa || 0), 0);

  return { tushum, xarajat, foyda: tushum - xarajat };
}

// ---------- UMUMIY KO'RSATKICHLAR ----------

async function umumiyYangila() {
  const oy = parseInt(document.getElementById('oyFilter').value);
  const yil = parseInt(document.getElementById('yilFilter').value);

  const { ijarachi, xarajat } = await yuklaKvBolimiHisobot(kvId);
  const ijIds = ijarachi.map(i => i.id);

  const { tushum, xarajat: xar, foyda } = await davrHisobla(oy, yil, ijIds, xarajat);

  document.getElementById('tushumVal').textContent = pulFmt(tushum);
  document.getElementById('xarajatVal').textContent = pulFmt(xar);
  document.getElementById('foydaVal').textContent = pulFmt(foyda);
}

// ---------- OYLAR KESIMIDA JADVAL ----------

async function oylarJadvali() {
  const yil = parseInt(document.getElementById('yilFilter').value);
  const container = document.getElementById('oylarTable');
  container.innerHTML = '<p class="loading">Yuklanmoqda...</p>';

  const { ijarachi, xarajat } = await yuklaKvBolimiHisobot(kvId);
  const ijIds = ijarachi.map(i => i.id);

  let html = `
    <table class="oylar-table">
      <thead>
        <tr><th>Oy</th><th>Tushum</th><th>Xarajat</th><th>Foyda</th></tr>
      </thead>
      <tbody>
  `;

  oylarData = [];

  for (let oy = 1; oy <= 12; oy++) {
    const { tushum, xarajat: xar, foyda } = await davrHisobla(oy, yil, ijIds, xarajat);
    if (tushum === 0 && xar === 0) continue;

    oylarData.push({ oy, yil, tushum, xarajat: xar, foyda });

    html += `
      <tr>
        <td>${OYLAR[oy - 1]} ${yil}</td>
        <td>${pulFmt(tushum)}</td>
        <td class="xarajat-cell">${pulFmt(xar)}</td>
        <td class="foyda-cell">${pulFmt(foyda)}</td>
      </tr>
    `;
  }

  if (!oylarData.length) {
    container.innerHTML = '<p class="empty">Ma\'lumot yo\'q</p>';
    return;
  }

  html += '</tbody></table>';
  container.innerHTML = html;
}

// ---------- IJARACHI TANLASH ----------

async function ijarachiSelectYukla() {
  const { ijarachi } = await yuklaKvBolimiHisobot(kvId);
  ijarachiList = ijarachi;
  const select = document.getElementById('ijarachiSelect');
  select.innerHTML = '<option value="">Ijarachi tanlang</option>';
  ijarachiList.forEach(ij => {
    const opt = document.createElement('option');
    opt.value = ij.id;
    opt.textContent = ij.ismi;
    select.appendChild(opt);
  });
}

// ---------- EXCEL EKSPORT ----------

function excelYukla(sheets, fileName) {
  const wb = XLSX.utils.book_new();
  for (const [nom, data] of Object.entries(sheets)) {
    const ws = XLSX.utils.json_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, nom);
  }
  XLSX.writeFile(wb, fileName);
}

document.getElementById('exportBtn').onclick = () => {
  if (!oylarData.length) { alert("Ma'lumot yo'q"); return; }
  const data = oylarData.map(o => ({
    Oy: `${OYLAR[o.oy - 1]} ${o.yil}`,
    Tushum: o.tushum,
    Xarajat: o.xarajat,
    Foyda: o.foyda
  }));
  excelYukla({ "Oylik hisobot": data }, `hisobot_${kvId}.xlsx`);
};

document.getElementById('exportIjarachiBtn').onclick = async () => {
  const ijId = document.getElementById('ijarachiSelect').value;
  if (!ijId) { alert("Ijarachini tanlang!"); return; }

  const ij = ijarachiList.find(i => String(i.id) === String(ijId));
  const { data } = await supabaseClient
    .from('tolov_tarixi')
    .select('summa, izoh, sana')
    .eq('ijarachi_id', ijId)
    .order('sana', { ascending: false });

  if (!data || !data.length) { alert("To'lov yo'q"); return; }

  const rows = data.map(t => ({
    Sana: sanaFmt(t.sana),
    Summa: t.summa,
    Izoh: t.izoh || ''
  }));

  excelYukla({ [ij?.ismi || 'Ijarachi']: rows }, `tolovlar_${ij?.ismi || ijId}.xlsx`);
};

// ---------- EVENTLAR ----------

document.getElementById('oyFilter').addEventListener('change', umumiyYangila);
document.getElementById('yilFilter').addEventListener('change', () => {
  umumiyYangila();
  oylarJadvali();
});

// ---------- ISHGA TUSHIRISH ----------

async function init() {
  if (!kvId) {
    document.getElementById('oylarTable').innerHTML =
      '<p class="empty">KV ID topilmadi. Bosh sahifadan qayta kiring.</p>';
    return;
  }

  const { kv } = await yuklaKvBolimi(kvId);
  const kvData = kv[0];
  if (kvData) document.getElementById('kvTitle').textContent = kvData.nomi + " — Hisobot";

  const bugun = new Date();
  document.getElementById('oyFilter').value = bugun.getMonth() + 1;
  document.getElementById('yilFilter').value = bugun.getFullYear();

  await ijarachiSelectYukla();
  await umumiyYangila();
  await oylarJadvali();
}

navYangila();
init();