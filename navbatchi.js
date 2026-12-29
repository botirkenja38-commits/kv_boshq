// ============================================
// 5-SAHIFA: NAVBATCHILIK
// ============================================

const kvId = kvIdOlish();

let ijarachiList = [];
let vazifaList = [];
let tarixList = [];

// ---------- TABLAR ----------

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// ---------- YORDAMCHI ----------

function nisbiyVaqt(sana) {
  const bugun = new Date(); bugun.setHours(0,0,0,0);
  const s = new Date(sana); s.setHours(0,0,0,0);
  const farq = Math.floor((bugun - s) / 86400000);
  if (farq === 0) return 'Bugun';
  if (farq === 1) return 'Kecha';
  return `${farq} kun oldin`;
}

function smsMatnTuz(ij, vazifa) {
  if (vazifa.sms_matn) {
    return vazifa.sms_matn
      .replace(/{ismi}/g, ij.ismi)
      .replace(/{vazifa}/g, vazifa.nomi)
      .replace(/{tavsif}/g, vazifa.tavsif || '');
  }
  return `Assalomu alaykum, ${ij.ismi}! Siz navbatchisiz. Vazifangiz: ${vazifa.nomi}. Bajarishingiz kerak: ${vazifa.tavsif || ''}`;
}

// ---------- 1-TAB: NAVBATCHILAR RENDER ----------

function renderNavbatchilar() {
  const container = document.getElementById('navbatchiList');

  const ijTarix = ijarachiList.map(ij => {
    const tarix = tarixList.filter(t => String(t.ijarachi_id) === String(ij.id));
    const oxirgi = tarix.sort((a, b) => new Date(b.sana) - new Date(a.sana))[0];
    const oxirgiVazifa = oxirgi ? vazifaList.find(v => String(v.id) === String(oxirgi.vazifa_id)) : null;
    return { ij, oxirgi, oxirgiVazifa };
  });

  // Tartib: eng uzoq vaqt ish qilmagan yuqorida, bugun qilganlar pastda
  ijTarix.sort((a, b) => {
    const da = a.oxirgi ? new Date(a.oxirgi.sana) : new Date(0);
    const db = b.oxirgi ? new Date(b.oxirgi.sana) : new Date(0);
    return da - db;
  });

  if (!ijTarix.length) {
    container.innerHTML = '<p class="empty">Ijarachi yo\'q</p>';
    return;
  }

  let html = '';
  for (const item of ijTarix) {
    const ij = item.ij;
    const oxirgi = item.oxirgi;
    const oxirgiVazifa = item.oxirgiVazifa;

    let rang = 'yashil';
    if (oxirgi) {
      const farq = Math.floor((new Date() - new Date(oxirgi.sana)) / 86400000);
      if (farq >= 7) rang = 'qizil';
      else if (farq >= 3) rang = 'sariq';
    }

    // Vazifa holati (kutilmoqda = hali qildi/qilmadi belgilanmagan)
    const kutilmoqda = oxirgi && oxirgi.holat === 'kutilmoqda';

    let vazifaHtml = '';
    if (oxirgi && oxirgiVazifa) {
      vazifaHtml = `
        <div class="nb-vazifa">📋 ${oxirgiVazifa.nomi}</div>
        <div class="nb-tavsif">${oxirgiVazifa.tavsif || ''}</div>
      `;
    } else {
      vazifaHtml = '<div class="nb-tavsif">Hali vazifa belgilanmagan</div>';
    }

    // 4 ta tugma: vazifa belgilangan va kutilmoqda bo'lsa
    let actionsHtml = '';
    if (kutilmoqda) {
      const tel = ij.nomer ? ij.nomer.replace(/\s/g, '') : '';
      const smsText = encodeURIComponent(smsMatnTuz(ij, oxirgiVazifa));
      actionsHtml = `
        <div class="nb-actions" onclick="event.stopPropagation()">
          ${tel ? `<a href="tel:${tel}" class="btn-call"><span class="icon">📞</span>Qo'ng'iroq</a>` : `<button class="btn-call" disabled><span class="icon">📞</span>Yo'q</button>`}
          ${tel ? `<a href="sms:${tel}?body=${smsText}" class="btn-sms"><span class="icon">✉️</span>SMS</a>` : `<button class="btn-sms" disabled><span class="icon">✉️</span>Yo'q</button>`}
          <button class="btn-bajardi" onclick="holatBelgila('${oxirgi.id}', 'bajardi')"><span class="icon">✅</span>Qildi</button>
          <button class="btn-bajarmadi" onclick="holatBelgila('${oxirgi.id}', 'bajarmadi')"><span class="icon">❌</span>Qilmadi</button>
        </div>
      `;
    } else {
      actionsHtml = `
        <div class="nb-actions" onclick="event.stopPropagation()">
          <button class="btn-vazifa" onclick="vazifaBelgiOch('${ij.id}')" style="grid-column: 1 / -1;"><span class="icon">📋</span>Vazifa belgilash</button>
        </div>
      `;
    }

    html += `
      <div class="nb-card ${rang}" onclick="tarixOch('${ij.id}')">
        <div class="nb-header">
          <span class="nb-name">${ij.ismi}</span>
          <span class="nb-time">${oxirgi ? nisbiyVaqt(oxirgi.sana) : 'Hech qachon'}</span>
        </div>
        ${vazifaHtml}
        ${actionsHtml}
      </div>
    `;
  }
  container.innerHTML = html;
}

// ---------- TARIX MODAL ----------

window.tarixOch = function(ijId) {
  const ij = ijarachiList.find(i => String(i.id) === String(ijId));
  if (!ij) return;

  const tarix = tarixList
    .filter(t => String(t.ijarachi_id) === String(ijId))
    .sort((a, b) => new Date(b.sana) - new Date(a.sana))
    .slice(0, 10);

  document.getElementById('tarixTitle').textContent = ij.ismi + ' — oxirgi 10 ta ish';
  const body = tarix.length
    ? tarix.map(t => {
        const v = vazifaList.find(v => String(v.id) === String(t.vazifa_id));
        let holatText = '';
        if (t.holat === 'bajardi') holatText = '✅ Bajardi';
        else if (t.holat === 'bajarmadi') holatText = '❌ Bajarmadi';
        else holatText = '⏳ Kutilmoqda';
        return `<div class="tarix-item">
          <span>${v ? v.nomi : 'Vazifa'} — ${nisbiyVaqt(t.sana)}</span>
          <span class="tarix-holat ${t.holat}">${holatText}</span>
        </div>`;
      }).join('')
    : '<p class="empty">Tarix yo\'q</p>';

  document.getElementById('tarixBody').innerHTML = body;
  document.getElementById('tarixModal').classList.add('active');
};

document.getElementById('tarixClose').onclick = () => {
  document.getElementById('tarixModal').classList.remove('active');
};

// ---------- VAZIFA BELGILASH ----------

window.vazifaBelgiOch = function(ijId) {
  const ij = ijarachiList.find(i => String(i.id) === String(ijId));
  if (!ij) return;

  document.getElementById('vazifaIjId').value = ijId;
  document.getElementById('vazifaIjName').textContent = ij.ismi;

  const select = document.getElementById('vazifaSelect');
  select.innerHTML = vazifaList.length
    ? vazifaList.map(v => `<option value="${v.id}">${v.nomi}</option>`).join('')
    : '<option value="">Vazifa yo\'q</option>';

  document.getElementById('vazifaBelgiModal').classList.add('active');
};

document.getElementById('vazifaBelgiSave').onclick = async () => {
  const ijId = document.getElementById('vazifaIjId').value;
  const vazifaId = document.getElementById('vazifaSelect').value;
  if (!vazifaId) { alert("Vazifani tanlang!"); return; }

  const { error } = await supabaseClient.from('navbatchi_tarix').insert({
    ijarachi_id: ijId,
    vazifa_id: vazifaId,
    holat: 'kutilmoqda',
    sana: new Date().toISOString()
  });

  if (error) { alert("Xatolik: " + error.message); return; }

  document.getElementById('vazifaBelgiModal').classList.remove('active');
  keshTozala();
  malumotYukla();
};

document.getElementById('vazifaBelgiCancel').onclick = () => {
  document.getElementById('vazifaBelgiModal').classList.remove('active');
};

// ---------- QILDI / QILMADI ----------

window.holatBelgila = async function(tarixId, holat) {
  const { error } = await supabaseClient
    .from('navbatchi_tarix')
    .update({ holat })
    .eq('id', tarixId);

  if (error) { alert("Xatolik: " + error.message); return; }
  keshTozala();
  malumotYukla();
};

// ---------- 2-TAB: VAZIFALAR ----------

function renderVazifalar() {
  const container = document.getElementById('vazifaList');
  if (!vazifaList.length) {
    container.innerHTML = '<p class="empty">Vazifa yo\'q. "+ Vazifa qo\'shish" tugmasini bosing.</p>';
    return;
  }

  let html = '';
  for (const v of vazifaList) {
    html += `
      <div class="vazifa-item">
        <div class="vazifa-info">
          <h4>${v.nomi}</h4>
          <p>${v.tavsif || ''}</p>
        </div>
        <div class="vazifa-actions">
          <button onclick="vazifaTahrirla('${v.id}')" title="Tahrirlash">✏️</button>
          <button onclick="vazifaOchirish('${v.id}')" title="O'chirish">🗑️</button>
        </div>
      </div>
    `;
  }
  container.innerHTML = html;
}

document.getElementById('addVazifaBtn').onclick = () => {
  document.getElementById('vazifaFormTitle').textContent = "Vazifa qo'shish";
  document.getElementById('vfId').value = '';
  document.getElementById('vfNomi').value = '';
  document.getElementById('vfTavsif').value = '';
  document.getElementById('vazifaFormModal').classList.add('active');
};

window.vazifaTahrirla = function(id) {
  const v = vazifaList.find(v => String(v.id) === String(id));
  if (!v) return;
  document.getElementById('vazifaFormTitle').textContent = "Vazifa tahrirlash";
  document.getElementById('vfId').value = v.id;
  document.getElementById('vfNomi').value = v.nomi;
  document.getElementById('vfTavsif').value = v.tavsif || '';
  document.getElementById('vazifaFormModal').classList.add('active');
};

document.getElementById('vazifaFormSave').onclick = async () => {
  const id = document.getElementById('vfId').value;
  const nomi = document.getElementById('vfNomi').value.trim();
  const tavsif = document.getElementById('vfTavsif').value.trim();

  if (!nomi) { alert("Nomini kiriting!"); return; }

  const data = { id_kv: kvId, nomi, tavsif: tavsif || null };

  if (id) {
    const { error } = await supabaseClient.from('vazifalar').update(data).eq('id', id);
    if (error) { alert("Xatolik: " + error.message); return; }
  } else {
    const { error } = await supabaseClient.from('vazifalar').insert(data);
    if (error) { alert("Xatolik: " + error.message); return; }
  }

  document.getElementById('vazifaFormModal').classList.remove('active');
  keshTozala();
  malumotYukla();
};

document.getElementById('vazifaFormCancel').onclick = () => {
  document.getElementById('vazifaFormModal').classList.remove('active');
};

window.vazifaOchirish = async function(id) {
  if (!confirm("Vazifani o'chirmoqchimisiz?")) return;
  const { error } = await supabaseClient.from('vazifalar').delete().eq('id', id);
  if (error) { alert("Xatolik: " + error.message); return; }
  keshTozala();
  malumotYukla();
};

// ---------- MA'LUMOT YUKLASH ----------

async function malumotYukla() {
  if (!kvId) {
    document.getElementById('navbatchiList').innerHTML =
      '<p class="empty">KV ID topilmadi. Bosh sahifadan qayta kiring.</p>';
    return;
  }

  try {
    const { kv } = await yuklaKvBolimi(kvId);
    const kvData = kv[0];
    if (kvData) document.getElementById('kvTitle').textContent = kvData.nomi + " — Navbatchilik";

    const data = await yuklaNavbatchi(kvId);
    ijarachiList = data.ijarachi;
    vazifaList = data.vazifa;
    tarixList = data.tarix;

    renderNavbatchilar();
    renderVazifalar();
  } catch (e) {
    document.getElementById('navbatchiList').innerHTML =
      `<p class="empty">Xatolik: ${e.message}</p>`;
  }
}

navYangila();
malumotYukla();