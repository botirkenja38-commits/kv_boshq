// ============================================
// 2-SAHIFA: IJARACHILAR
// ============================================

const kvId = kvIdOlish();
let ijarachiList = [];
let tolovlar = [];
let currentDetailId = null;

// ---------- YORDAMCHI: SMS HAVOLA ----------

function smsHavola(ij) {
  const tel = (ij.nomer || '').replace(/\s/g, '');
  if (!tel) { alert("Telefon raqami yo'q!"); return; }

  const h = ijarachiHolati(ij, tolovlar);
  let matn = '';

  if (h.holat === 'qarzdor') {
    matn = `Assalomu alaykum, ${ij.ismi}! Sizning to'lovingiz kechikdi. Qarz: ${pulFmt(h.qarz)}. Iltimos, tezroq to'lovni amalga oshiring.`;
  } else if (h.holat === 'yaqin') {
    matn = `Assalomu alaykum, ${ij.ismi}! Sizning to'lov muddatingiz ${h.farqKun} kundan keyin. Oylik to'lov: ${pulFmt(ij.oylik_tolov)}. Iltimos, tayyorlab qo'ying.`;
  } else if (h.holat === 'oldindan') {
    matn = `Assalomu alaykum, ${ij.ismi}! Sizning oldindan to'lovingiz: ${pulFmt(h.oldindan)}. Rahmat!`;
  } else {
    matn = `Assalomu alaykum, ${ij.ismi}! Bugun sizning to'lov kuningiz. Oylik to'lov: ${pulFmt(ij.oylik_tolov)}. Iltimos, to'lovni amalga oshiring.`;
  }

  window.location.href = `sms:${tel}?body=${encodeURIComponent(matn)}`;
}

// ---------- RENDER: KARTALAR ----------

function renderKartalar() {
  const container = document.getElementById('listContainer');
  const xonaFiltri = document.getElementById('xonaFilter').value;

  let list = ijarachiList;
  if (xonaFiltri) list = list.filter(ij => ij.hona === xonaFiltri);

  if (!list.length) {
    container.innerHTML = '<p class="empty">Ijarachi yo\'q. "+ Ijarachi" tugmasini bosing.</p>';
    return;
  }

  const tartib = { qizil: 1, sariq: 2, yashil: 3 };
  const listRang = list.map(ij => ({ ij, ...ijarachiHolati(ij, tolovlar) }));
  listRang.sort((a, b) => tartib[a.rang] - tartib[b.rang]);

  let html = '';
  let joriyGuruh = '';

  for (const item of listRang) {
    const ij = item.ij;
    const h = item;

    if (joriyGuruh !== h.rang) {
      joriyGuruh = h.rang;
      const nomlar = {
        qizil: '🔴 QARZDORLAR',
        sariq: '🟡 TO\'LOVI YAQIN',
        yashil: '🟢 YAXSHI'
      };
      html += `<div class="group-title ${h.rang}">${nomlar[h.rang]}</div>`;
    }

    let qarzHtml = '';
    if (h.holat === 'qarzdor') {
      qarzHtml = `<div class="ij-qarz qarzdor">🔴 Qarz: ${pulFmt(h.qarz)}</div>`;
    } else if (h.holat === 'oldindan') {
      qarzHtml = `<div class="ij-qarz oldindan">🟢 Oldindan to'lov: ${pulFmt(h.oldindan)}</div>`;
    } else if (h.holat === 'yaqin') {
      qarzHtml = `<div class="ij-qarz yaqin">🟡 To'lov yaqin (${h.farqKun} kun)</div>`;
    } else {
      qarzHtml = `<div class="ij-qarz yaxshi">Qarz: 0 so'm</div>`;
    }

    html += `
      <div class="ij-card ${h.rang}" onclick="showDetail('${ij.id}')">
        <div class="ij-header">
          ${ij.profil_rasm
            ? `<img src="${ij.profil_rasm}" class="ij-avatar" loading="lazy">`
            : `<div class="ij-avatar">👤</div>`}
          <div class="ij-info">
            <h3>${ij.ismi}</h3>
            <p>📅 Kelgan: ${sanaFmt(ij.kelgan_kun)}</p>
            <p>💰 Oylik: ${pulFmt(ij.oylik_tolov)}</p>
            ${qarzHtml}
          </div>
        </div>
        <div class="ij-actions" onclick="event.stopPropagation()">
          ${ij.nomer ? `<button onclick="window.location.href='tel:${ij.nomer.replace(/\s/g,'')}'"><span class="icon">📞</span>Qo'ng'iroq</button>` : `<button disabled><span class="icon">📞</span>Yo'q</button>`}
          ${ij.telegram ? `<button onclick="window.open('https://t.me/${ij.telegram.replace('@','')}','_blank')"><span class="icon">✈️</span>Telegram</button>` : `<button disabled><span class="icon">✈️</span>Yo'q</button>`}
          <button class="btn-sms" onclick="smsYuborish('${ij.id}')"><span class="icon">✉️</span>SMS</button>
          <button class="btn-pay" onclick="tolovOch('${ij.id}')"><span class="icon">💰</span>To'lov</button>
        </div>
      </div>
    `;
  }

  container.innerHTML = html;
}

// ---------- SMS YUBORISH ----------

window.smsYuborish = function(id) {
  const ij = ijarachiList.find(i => String(i.id) === String(id));
  if (!ij) return;
  smsHavola(ij);
};

// ---------- TO'LIQ MA'LUMOT MODALI ----------

window.showDetail = function(id) {
  const ij = ijarachiList.find(i => String(i.id) === String(id));
  if (!ij) return;
  currentDetailId = id;

  const h = ijarachiHolati(ij, tolovlar);
  const kelganOylar = hisoblaOylar(ij.kelgan_kun, new Date());
  const kerak = kelganOylar * Number(ij.oylik_tolov || 0);
  const tolangan = tolovlar
    .filter(t => String(t.ijarachi_id) === String(id))
    .reduce((s, t) => s + Number(t.summa || 0), 0);

  // ── OXIRGI 3 OY ──
  const bugun = new Date();
  const oylarHtml = (() => {
    let qoldiq = tolangan;
    let html = '';

    // Kelgan oydan boshlab emas, BUGUNDAN orqaga 3 oy
    for (let i = 2; i >= 0; i--) {
      const oySana = new Date(bugun.getFullYear(), bugun.getMonth() - i, 1);
      const oyNomi = oySana.toLocaleString('uz-UZ', { month: 'long', year: 'numeric' });

      // Kelgan oydan oldingi oylarni o'tkazib yuborish
      const kelganSana = new Date(ij.kelgan_kun);
      if (oySana < new Date(kelganSana.getFullYear(), kelganSana.getMonth(), 1)) continue;

      if (qoldiq >= Number(ij.oylik_tolov)) {
        html += `<div class="month-row"><span>${oyNomi}</span><span class="ok">✅ To'liq</span></div>`;
        qoldiq -= Number(ij.oylik_tolov);
      } else if (qoldiq > 0) {
        html += `<div class="month-row"><span>${oyNomi}</span><span class="qoldiq">❌ Qoldiq: ${pulFmt(Number(ij.oylik_tolov) - qoldiq)}</span></div>`;
        qoldiq = 0;
      } else {
        html += `<div class="month-row"><span>${oyNomi}</span><span class="qoldiq">❌ Qoldiq: ${pulFmt(ij.oylik_tolov)}</span></div>`;
      }
    }
    return html;
  })();

  document.getElementById('dTitle').textContent = ij.ismi;
  document.getElementById('dBody').innerHTML = `
    ${ij.profil_rasm ? `<img src="${ij.profil_rasm}" class="detail-avatar">` : ''}
    <div class="detail-row"><span class="label">Telefon</span><span class="value">${ij.nomer || '—'}</span></div>
    <div class="detail-row"><span class="label">Telegram</span><span class="value">${ij.telegram || '—'}</span></div>
    <div class="detail-row"><span class="label">Xona</span><span class="value">${ij.hona || '—'}</span></div>
    <div class="detail-row"><span class="label">Karavot</span><span class="value">${ij.karavat || '—'}</span></div>
    <div class="detail-row"><span class="label">Kelgan</span><span class="value">${sanaFmt(ij.kelgan_kun)}</span></div>
    <div class="detail-row"><span class="label">Oylik to'lov</span><span class="value">${pulFmt(ij.oylik_tolov)}</span></div>
    <div class="detail-row"><span class="label">Umumiy kerak</span><span class="value">${pulFmt(kerak)}</span></div>
    <div class="detail-row"><span class="label">Umumiy to'langan</span><span class="value">${pulFmt(tolangan)}</span></div>
    ${h.holat === 'qarzdor'
      ? `<div class="detail-row"><span class="label">Qarz</span><span class="value qarzdor">${pulFmt(h.qarz)}</span></div>`
      : h.holat === 'oldindan'
        ? `<div class="detail-row"><span class="label">Oldindan to'lov</span><span class="value oldindan">${pulFmt(h.oldindan)}</span></div>`
        : ''}
    <div class="detail-section-title">Oxirgi 3 oy</div>
    ${oylarHtml || '<p class="empty">Ma\'lumot yo\'q</p>'}
  `;
  document.getElementById('detailModal').classList.add('active');
};

document.getElementById('dBtnEdit').onclick = () => tahrirla(currentDetailId);
document.getElementById('dBtnDelete').onclick = () => ochirish(currentDetailId);
document.getElementById('dBtnClose').onclick = () => {
  document.getElementById('detailModal').classList.remove('active');
};

// ---------- TO'LOV ----------

window.tolovOch = function(id) {
  const ij = ijarachiList.find(i => String(i.id) === String(id));
  if (!ij) return;
  document.getElementById('detailModal').classList.remove('active');
  document.getElementById('payId').value = id;
  document.getElementById('payName').textContent = ij.ismi;
  document.getElementById('paySumma').value = ij.oylik_tolov;
  document.getElementById('payIzoh').value = '';
  document.getElementById('payModal').classList.add('active');
};

document.getElementById('paySave').onclick = async () => {
  const id = document.getElementById('payId').value;
  const summa = parseFloat(document.getElementById('paySumma').value);
  const izoh = document.getElementById('payIzoh').value.trim();

  if (!summa || summa <= 0) { alert("Summani kiriting!"); return; }

  const { error } = await supabaseClient.from('tolov_tarixi').insert({
    ijarachi_id: id,
    summa,
    izoh: izoh || null
  });

  if (error) { alert("Xatolik: " + error.message); return; }

  document.getElementById('payModal').classList.remove('active');
  keshTozala();
  malumotYukla();
};

document.getElementById('payCancel').onclick = () => {
  document.getElementById('payModal').classList.remove('active');
};

// ---------- IJARACHI QO'SHISH / TAHRIRLASH ----------

document.getElementById('addBtn').onclick = () => {
  if (!kvId) { alert("KV tanlanmagan!"); return; }
  document.getElementById('formTitle').textContent = "Ijarachi qo'shish";
  document.getElementById('fId').value = '';
  ['fIsmi','fNomer','fTelegram','fOylik','fKelgan','fHona','fKaravat'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('fProfil').value = '';
  document.getElementById('formModal').classList.add('active');
};

function tahrirla(id) {
  document.getElementById('detailModal').classList.remove('active');
  const ij = ijarachiList.find(i => String(i.id) === String(id));
  if (!ij) return;
  document.getElementById('formTitle').textContent = "Ijarachi tahrirlash";
  document.getElementById('fId').value = ij.id;
  document.getElementById('fIsmi').value = ij.ismi;
  document.getElementById('fNomer').value = ij.nomer || '';
  document.getElementById('fTelegram').value = ij.telegram || '';
  document.getElementById('fOylik').value = ij.oylik_tolov;
  document.getElementById('fKelgan').value = ij.kelgan_kun || '';
  document.getElementById('fHona').value = ij.hona || '';
  document.getElementById('fKaravat').value = ij.karavat || '';
  document.getElementById('fProfil').value = '';
  document.getElementById('formModal').classList.add('active');
}

async function rasmYukla(file, id) {
  if (!file) return null;
  const ext = file.name.split('.').pop();
  const nom = `${id}_profil_${Date.now()}.${ext}`;
  const { error } = await supabaseClient.storage
    .from('rasmlar').upload(nom, file, { upsert: true });
  if (error) { console.error(error); return null; }
  const { data } = supabaseClient.storage.from('rasmlar').getPublicUrl(nom);
  return data.publicUrl;
}

document.getElementById('formSave').onclick = async () => {
  const id = document.getElementById('fId').value;
  const ismi = document.getElementById('fIsmi').value.trim();
  if (!ismi) { alert("Ismni kiriting!"); return; }

  const data = {
    id_kv: kvId,
    ismi,
    nomer: document.getElementById('fNomer').value.trim() || null,
    telegram: document.getElementById('fTelegram').value.trim() || null,
    oylik_tolov: parseFloat(document.getElementById('fOylik').value) || 0,
    kelgan_kun: document.getElementById('fKelgan').value || null,
    hona: document.getElementById('fHona').value.trim() || null,
    karavat: document.getElementById('fKaravat').value.trim() || null
  };

  let yangiId = id;

  if (id) {
    const { error } = await supabaseClient.from('ijarachi').update(data).eq('id', id);
    if (error) { alert("Xatolik: " + error.message); return; }
  } else {
    const { data: yangi, error } = await supabaseClient.from('ijarachi')
      .insert(data).select().single();
    if (error) { alert("Xatolik: " + error.message); return; }
    yangiId = yangi.id;
  }

  const file = document.getElementById('fProfil').files[0];
  if (file) {
    const url = await rasmYukla(file, yangiId);
    if (url) {
      await supabaseClient.from('ijarachi').update({ profil_rasm: url }).eq('id', yangiId);
    }
  }

  document.getElementById('formModal').classList.remove('active');
  keshTozala();
  malumotYukla();
};

document.getElementById('formCancel').onclick = () => {
  document.getElementById('formModal').classList.remove('active');
};

// ---------- O'CHIRISH ----------

function ochirish(id) {
  document.getElementById('detailModal').classList.remove('active');
  const ij = ijarachiList.find(i => String(i.id) === String(id));
  document.getElementById('deleteIjarachiNomi').textContent = ij?.ismi || '';
  document.getElementById('deleteModal').classList.add('active');
  document.getElementById('deleteConfirm').onclick = async () => {
    const { error } = await supabaseClient.from('ijarachi').delete().eq('id', id);
    if (error) { alert("Xatolik: " + error.message); return; }
    document.getElementById('deleteModal').classList.remove('active');
    keshTozala();
    malumotYukla();
  };
}

document.getElementById('deleteCancel').onclick = () => {
  document.getElementById('deleteModal').classList.remove('active');
};

// ---------- XONA FILTRI ----------

function xonaFiltriniYukla() {
  const select = document.getElementById('xonaFilter');
  select.innerHTML = '<option value="">Barchasi</option>';
  const xonalar = [...new Set(ijarachiList.map(ij => ij.hona).filter(Boolean))].sort();
  xonalar.forEach(x => {
    const opt = document.createElement('option');
    opt.value = x;
    opt.textContent = x;
    select.appendChild(opt);
  });
}

document.getElementById('xonaFilter').addEventListener('change', renderKartalar);

// ---------- MA'LUMOT YUKLASH ----------

async function malumotYukla() {
  if (!kvId) {
    document.getElementById('listContainer').innerHTML =
      '<p class="empty">KV ID topilmadi. Bosh sahifadan qayta kiring.</p>';
    return;
  }

  try {
    const data = await yuklaKvBolimi(kvId);
    const kv = data.kv[0];
    if (kv) document.getElementById('kvTitle').textContent = kv.nomi + " — Ijarachilar";

    ijarachiList = data.ijarachi.filter(ij => String(ij.id_kv) === String(kvId));
    tolovlar = data.tolov;

    xonaFiltriniYukla();
    renderKartalar();
  } catch (e) {
    document.getElementById('listContainer').innerHTML =
      `<p class="empty">Xatolik: ${e.message}</p>`;
  }
}

navYangila();
malumotYukla();