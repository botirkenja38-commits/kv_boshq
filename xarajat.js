// ============================================
// 3-SAHIFA: XARAJATLAR
// ============================================

const kvId = kvIdOlish();
let xarajatList = [];

// ---------- RENDER ----------

function renderXarajatlar() {
  const container = document.getElementById('xarajatList');

  if (!xarajatList.length) {
    container.innerHTML = '<p class="empty">Xarajat yo\'q</p>';
    return;
  }

  let html = '';
  for (const x of xarajatList) {
    html += `
      <div class="xarajat-item">
        <div class="xarajat-info">
          <div class="kategoriya">${x.kategoriya}</div>
          <div class="sana">${sanaFmt(x.sana)}</div>
          ${x.izoh ? `<div class="izoh">${x.izoh}</div>` : ''}
        </div>
        <div class="xarajat-right">
          <span class="xarajat-summa">${pulFmt(x.summa)}</span>
          <button class="btn-bekor" onclick="bekorQilish('${x.id}')">Bekor</button>
        </div>
      </div>
    `;
  }
  container.innerHTML = html;
}

// ---------- QO'SHISH ----------

document.getElementById('qoshishBtn').onclick = async () => {
  if (!kvId) { alert("KV tanlanmagan!"); return; }

  const kategoriya = document.getElementById('kategoriya').value;
  const summa = parseFloat(document.getElementById('miqdor').value);
  const izoh = document.getElementById('izoh').value.trim();

  if (!summa || summa <= 0) { alert("Miqdorni kiriting!"); return; }

  const { error } = await supabaseClient.from('xarajat').insert({
    id_kv: kvId,
    kategoriya,
    summa,
    izoh: izoh || null
  });

  if (error) { alert("Xatolik: " + error.message); return; }

  document.getElementById('miqdor').value = '';
  document.getElementById('izoh').value = '';
  keshTozala();
  malumotYukla();
};

// ---------- BEKOR QILISH ----------

window.bekorQilish = async function(id) {
  if (!confirm("Xarajatni o'chirmoqchimisiz?")) return;
  const { error } = await supabaseClient.from('xarajat').delete().eq('id', id);
  if (error) { alert("Xatolik: " + error.message); return; }
  keshTozala();
  malumotYukla();
};

// ---------- MA'LUMOT YUKLASH ----------

async function malumotYukla() {
  if (!kvId) {
    document.getElementById('xarajatList').innerHTML =
      '<p class="empty">KV ID topilmadi. Bosh sahifadan qayta kiring.</p>';
    return;
  }

  const container = document.getElementById('xarajatList');
  container.innerHTML = '<p class="loading">Yuklanmoqda...</p>';

  try {
    // KV nomini olish
    const { kv } = await yuklaKvBolimi(kvId);
    const kvData = kv[0];
    if (kvData) document.getElementById('kvTitle').textContent = kvData.nomi + " — Xarajatlar";

    // Xarajatlarni yuklash (kesh bilan)
    xarajatList = await yuklaXarajat(kvId);
    renderXarajatlar();
  } catch (e) {
    container.innerHTML = `<p class="empty">Xatolik: ${e.message}</p>`;
  }
}

navYangila();
malumotYukla();