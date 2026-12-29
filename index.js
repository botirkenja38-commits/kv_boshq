// ============================================
// 1-SAHIFA: KV LAR RO'YXATI
// ============================================

let barchaKvlar = [];
let barchaIjarachilar = [];
let barchaTolovlar = [];

// ---------- RENDER: STATISTIKA ----------

function renderStatistika() {
  const yaqinlar = [];
  const qarzdorlar = [];

  barchaIjarachilar.forEach(ij => {
    const h = ijarachiHolati(ij, barchaTolovlar);
    if (h.holat === 'qarzdor') qarzdorlar.push({ ij, ...h });
    if (h.holat === 'yaqin') yaqinlar.push({ ij, ...h });
  });

  document.getElementById('jamiSoni').textContent = barchaIjarachilar.length;
  document.getElementById('yaqinSoni').textContent = yaqinlar.length;
  document.getElementById('qarzdorSoni').textContent = qarzdorlar.length;

  // To'lovi yaqin modal
  document.getElementById('statYaqin').onclick = () => {
    const body = yaqinlar.length
      ? yaqinlar.map(({ ij, farqKun }) => {
          const kv = barchaKvlar.find(k => String(k.id) === String(ij.id_kv));
          return `<div class="list-item">
            <span>${ij.ismi} — ${kv ? kv.nomi : ''}</span>
            <span class="kun">${farqKun} kun</span>
          </div>`;
        }).join('')
      : '<p class="empty">Yo\'q</p>';
    ochishListModal('⏰ To\'lovi yaqin ijarachilar', body);
  };

  // Qarzdor modal
  document.getElementById('statQarzdor').onclick = () => {
    const body = qarzdorlar.length
      ? qarzdorlar.map(({ ij, qarz }) => {
          const kv = barchaKvlar.find(k => String(k.id) === String(ij.id_kv));
          return `<div class="list-item">
            <span>${ij.ismi} — ${kv ? kv.nomi : ''}</span>
            <span class="qarz">${pulFmt(qarz)}</span>
          </div>`;
        }).join('')
      : '<p class="empty">Yo\'q</p>';
    ochishListModal('🔴 Qarzdor ijarachilar', body);
  };
}

function ochishListModal(title, body) {
  document.getElementById('listModalTitle').textContent = title;
  document.getElementById('listModalBody').innerHTML = body;
  document.getElementById('listModal').classList.add('active');
}

document.getElementById('listCloseBtn').onclick = () => {
  document.getElementById('listModal').classList.remove('active');
};

// ---------- RENDER: KV LAR ----------

function renderKvlar() {
  const container = document.getElementById('kvList');
  if (!barchaKvlar.length) {
    container.innerHTML = '<p class="empty">KV yo\'q. "+ KV Qo\'shish" tugmasini bosing.</p>';
    return;
  }

  const tartib = { qizil: 1, sariq: 2, yashil: 3 };

  const kvlarRang = barchaKvlar.map(kv => {
    const ijarachilar = barchaIjarachilar.filter(ij => String(ij.id_kv) === String(kv.id));
    let engYomon = 'yashil';
    if (ijarachilar.length) {
      const ranglar = ijarachilar.map(ij => ijarachiHolati(ij, barchaTolovlar).rang);
      for (const r of ranglar) {
        if (tartib[r] < tartib[engYomon]) engYomon = r;
      }
    }
    return { kv, rang: engYomon, soni: ijarachilar.length };
  });

  kvlarRang.sort((a, b) => tartib[a.rang] - tartib[b.rang]);

  let html = '';
  for (const item of kvlarRang) {
    const kv = item.kv;
    const boshJoy = Math.max(0, Number(kv.sigimi || 0) - item.soni);

    html += `
      <div class="kv-card ${item.rang}" onclick="kvOch('${kv.id}')">
        <div class="kv-info">
          <h3>${kv.nomi}</h3>
          <p>Sig'imi: ${kv.sigimi} kishi  |  👥 ${item.soni} kishi bor</p>
          <div class="kv-count">Bo'sh joy: ${boshJoy} ta</div>
        </div>
        <div class="kv-actions" onclick="event.stopPropagation()">
          <button onclick="tahrirla('${kv.id}')" title="Tahrirlash">✏️</button>
          <button onclick="ochirish('${kv.id}')" title="O'chirish">🗑️</button>
        </div>
      </div>
    `;
  }
  container.innerHTML = html;
}

// ---------- KV TANLASH → IJARACHI SAHIFASI ----------

window.kvOch = function(id) {
  localStorage.setItem('tanlanganKvId', id);
  window.location.href = `ijarachi.html?id=${id}`;
};

// ---------- KV QO'SHISH / TAHRIRLASH ----------

document.getElementById('addKvBtn').onclick = () => {
  document.getElementById('kvModalTitle').textContent = "KV Qo'shish";
  document.getElementById('kvId').value = '';
  document.getElementById('kvNomi').value = '';
  document.getElementById('kvSigimi').value = 1;
  document.getElementById('kvModal').classList.add('active');
};

window.tahrirla = function(id) {
  const kv = barchaKvlar.find(k => String(k.id) === String(id));
  if (!kv) return;
  document.getElementById('kvModalTitle').textContent = "KV Tahrirlash";
  document.getElementById('kvId').value = kv.id;
  document.getElementById('kvNomi').value = kv.nomi;
  document.getElementById('kvSigimi').value = kv.sigimi;
  document.getElementById('kvModal').classList.add('active');
};

document.getElementById('kvSaveBtn').onclick = async () => {
  const id = document.getElementById('kvId').value;
  const nomi = document.getElementById('kvNomi').value.trim();
  const sigimi = parseInt(document.getElementById('kvSigimi').value) || 1;

  if (!nomi) { alert("Nomini kiriting!"); return; }

  const data = { nomi, sigimi };

  if (id) {
    const { error } = await supabaseClient.from('kv').update(data).eq('id', id);
    if (error) { alert("Xatolik: " + error.message); return; }
  } else {
    const { error } = await supabaseClient.from('kv').insert(data);
    if (error) { alert("Xatolik: " + error.message); return; }
  }

  document.getElementById('kvModal').classList.remove('active');
  keshTozala();
  malumotYukla();
};

document.getElementById('kvCancelBtn').onclick = () => {
  document.getElementById('kvModal').classList.remove('active');
};

window.ochirish = async function(id) {
  if (!confirm("KV ni o'chirmoqchimisiz? Ichidagi ijarachilar ham o'chadi!")) return;
  const { error } = await supabaseClient.from('kv').delete().eq('id', id);
  if (error) { alert("Xatolik: " + error.message); return; }
  keshTozala();
  malumotYukla();
};

// ---------- MA'LUMOT YUKLASH ----------

async function malumotYukla() {
  const container = document.getElementById('kvList');
  container.innerHTML = '<p class="loading">Yuklanmoqda...</p>';

  try {
    const data = await yuklaKvBolimi();
    barchaKvlar = data.kv;
    barchaIjarachilar = data.ijarachi;
    barchaTolovlar = data.tolov;

    renderStatistika();
    renderKvlar();
  } catch (e) {
    container.innerHTML = `<p class="empty">Xatolik: ${e.message}</p>`;
  }
}

malumotYukla();