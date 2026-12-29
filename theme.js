// ============================================
// TUNGI/KUNDUZGI REJIM
// Topbar ichiga tugma qo'shadi (ustiga chiqmaydi)
// ============================================

(function() {
  const saved = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
})();

function themeToggle() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);

  const btn = document.getElementById('themeToggle');
  if (btn) btn.textContent = next === 'dark' ? '🌙' : '☀️';
}

document.addEventListener('DOMContentLoaded', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const btn = document.createElement('button');
  btn.id = 'themeToggle';
  btn.className = 'theme-toggle';
  btn.textContent = current === 'dark' ? '🌙' : '☀️';
  btn.title = 'Tungi/kunduzgi rejim';
  btn.onclick = themeToggle;

  // Topbar ichiga qo'shamiz (agar mavjud bo'lsa)
  const topbar = document.querySelector('.topbar');
  if (topbar) {
    topbar.appendChild(btn);
  } else {
    // Topbar yo'q bo'lsa — fixed holatda
    document.body.appendChild(btn);
  }
});