// ============================================
// 6-SAHIFA: SMS SOZLAMALARI
// ============================================

const kvId = kvIdOlish();
let shablonList = [];

const TUR_NOMLARI = {
  tolov_eslatma: "To'lovga eslatma",
  tolov_kuni: "To'lov kuni",
  kechikish: "Kechikish",
  navbatchilik: "Navbatchilik"
};

const TUR_ICON = {
  tolov_eslatma: "💰",
  tolov_kuni: "📅",
  kechikish: "⚠️",
  navbatchilik: "🧹"
};

// ---------- RENDER ----------

function renderShablonlar() {
  const container = document.getElementById('shablonList');

  if (!shablonList.length) {
    container.innerHTML = '<p class="empty">Shablon yo\'q</p>';
    return;
  }

  // Tartib: tolov_eslatma, tolov_kuni, kechikish, navbatchilik
  const tartib = { tolov_eslatma: 1, tolov_kuni: 2, kechikish: 3, navbatchilik: 4 };
  shablonList.sort((a, b) => (tartib[a.tur] || 99) - (tartib[b.tur] || 99));

  let html = '';
  for (const s of shablonList) {
    html += `
      <div class="shablon-card">
        <div class="shablon-header">
          <span class="shablon-title">${TUR_ICON[s.tur] || '📝'} ${s.nomi}</span>
          <span class="shablon-tur">${TUR_NOMLARI[s.tur] || s.tur}</span>
        </div>
        <div class="shablon-matn">${s.matn}</div>
        <button class="shablon-btn" onclick="tahrirla('${s.id}')">✏️ Tahrirlash</button>
      </div>
    `;
  }
  container.innerHTML = html;
}

// ---------- TAHRIRLASH ----------

window.tahrirla = function(id) {
  const s = shablonList.find(s => String(s.id) === String(id));
  if (!s) return;

  document.getElementById('editTitle').textContent = "Shablonni tahrirlash";
  document.getElementById('editId').value = s.id;
  document.getElementById('editNomi').value = s.nomi;
  document.getElementById('editMatn').value = s.matn;
  document.getElementById('editModal').classList.add('active');
};

document.getElementById('editSave').onclick = async () => {
  const id = document.getElementById('editId').value;
  const nomi = document.getElementById('editNomi').value.trim();
  const matn = document.getElementById('editMatn').value.trim();

  if (!nomi) { alert("Nomini kiriting!"); return; }
  if (!matn) { alert("Matnni kiriting!"); return; }

  const { error } = await supabaseClient
    .from('sms_shablonlar')
    .update({ nomi, matn })
    .eq('id', id);

  if (error) { alert("Xatolik: " + error.message); return; }

  document.getElementById('editModal').classList.remove('active');
  keshTozala();
  malumotYukla();
};

document.getElementById('editCancel').onclick = () => {
  document.getElementById('editModal').classList.remove('active');
};

// ---------- MA'LUMOT YUKLASH ----------

async function malumotYukla() {
  if (!kvId) {
    document.getElementById('shablonList').innerHTML =
      '<p class="empty">KV ID topilmadi. Bosh sahifadan qayta kiring.</p>';
    return;
  }

  const container = document.getElementById('shablonList');
  container.innerHTML = '<p class="loading">Yuklanmoqda...</p>';

  try {
    const { kv } = await yuklaKvBolimi(kvId);
    const kvData = kv[0];
    if (kvData) document.getElementById('kvTitle').textContent = kvData.nomi + " — SMS sozlamalari";

    shablonList = await yuklaSmsShablon(kvId);
    renderShablonlar();
  } catch (e) {
    container.innerHTML = `<p class="empty">Xatolik: ${e.message}</p>`;
  }
}

navYangila();
malumotYukla();