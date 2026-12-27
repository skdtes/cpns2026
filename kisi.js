/* ============================================================================
   KISI-KISI SKD (KepmenPANRB 674 Tahun 2026): pilihan Topik di Bank Soal dan pemeriksaan
   paket ujian. Hanya memberi keterangan; soal tidak diubah dan penyimpanan tidak dihalangi.
   Dimuat SETELAH app.js. Ubah daftar KISI bila keputusan berganti.
   ============================================================================ */
'use strict';
const Kisi = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml_(String(s == null ? '' : s));
  const DASAR = 'KepmenPANRB 674/2026';
  const RESMI = { TWK: 30, TIU: 35, TKP: 45 };
  // [nama baku, pola pengenal pada kolom Topik]
  const KISI = {
    TWK: [['Nasionalisme', /nasionalis/], ['Integritas', /integritas/], ['Bela Negara', /bela negara/],
      ['Empat Konsensus Kebangsaan', /konsensus|pilar|pancasila|uud|undang.undang dasar|bhinneka|nkri/], ['Bahasa Indonesia', /bahasa/]],
    TIU: [['Verbal - Silogisme', /silogisme/], ['Verbal - Penalaran Induktif', /induktif/], ['Verbal - Analitis', /analitis|penalaran analisis/],
      ['Numerik - Berhitung', /berhitung|hitung|aritmetika/], ['Numerik - Deret Angka', /deret/], ['Numerik - Perbandingan Kuantitatif', /perbandingan/], ['Numerik - Soal Cerita', /cerita/],
      ['Figural - Serial', /serial/], ['Figural - Analogi', /(figural|gambar).*analogi|analogi.*(figural|gambar)/], ['Figural - Penalaran Matriks', /matri(k|ks)/]],
    TKP: [['Pelayanan Publik', /pelayanan/], ['Jejaring Kerja', /jejaring|jaringan kerja/], ['Sosial Budaya', /sosial|budaya/],
      ['Teknologi Informasi dan Komunikasi', /teknologi|(^|[^a-z])tik([^a-z]|$)/], ['Profesionalisme', /profesional/], ['Anti Radikalisme', /radikal/]]
  };
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

  // Cocokkan topik soal: { nama } bila ada di kisi-kisi, { nama: null, catatan } bila tidak.
  function cocok(subtes, topik) {
    const t = norm(topik); if (!t) return { nama: null, catatan: 'kosong' };
    const k = (KISI[subtes] || []).find((x) => x[1].test(t));
    if (k) return { nama: k[0] };
    if (subtes === 'TIU' && /ketidaksamaan/.test(t)) return { nama: null, catatan: 'ketidaksamaan tidak tercantum lagi' };
    if (subtes === 'TIU' && /analogi/.test(t)) return { nama: null, catatan: 'analogi verbal tidak tercantum lagi (bila ini gambar, tulis "Figural - Analogi")' };
    return { nama: null, catatan: 'tidak dikenali' };
  }

  function jumlahOpsi(s) {
    try { const o = JSON.parse(s.opsi_json || '[]'); if (Array.isArray(o) && o.length) return o.length; } catch (e) { /* abaikan */ }
    return Array.isArray(s.opsi) ? s.opsi.length : 0;
  }

  // daftar: soal terpilih [{ subtes, topik, opsi_json }]
  function periksa(daftar) {
    return ['TWK', 'TIU', 'TKP'].map((st) => {
      const soal = daftar.filter((s) => skdSubtes_(s) === st);
      const ada = new Set(), luar = {};
      soal.forEach((s) => { const c = cocok(st, s.topik); if (c.nama) ada.add(c.nama); else { const k = (String(s.topik || '').trim() || '(tanpa topik)') + (c.catatan === 'kosong' ? '' : ' — ' + c.catatan); luar[k] = (luar[k] || 0) + 1; } });
      return { st, n: soal.length, resmi: RESMI[st], belum: KISI[st].map((x) => x[0]).filter((x) => !ada.has(x)), luar,
        opsi: st === 'TKP' ? soal.filter((s) => jumlahOpsi(s) && jumlahOpsi(s) !== 5).length : 0 };
    });
  }

  function tampilkan() {
    const acuan = $('skd-kurang-info'); if (!acuan) return;
    let box = $('skd-kisi-info');
    if (!box) { box = document.createElement('details'); box.id = 'skd-kisi-info'; box.style.margin = '.6rem 0'; acuan.parentNode.insertBefore(box, acuan.nextSibling); }
    const pool = Guru._poolSkd || {}; const semua = [].concat(pool.TWK || [], pool.TIU || [], pool.TKP || []);
    const pilih = new Set(Array.from(document.querySelectorAll('.chk-soal-ujian:checked')).map((c) => c.value));
    const daftar = semua.filter((s) => pilih.has(String(s.id)));
    if (!daftar.length) { box.innerHTML = `<summary><b>Pemeriksaan kisi-kisi (${DASAR})</b></summary><p class="subtitle">Pilih soal untuk diperiksa.</p>`; return; }
    const h = periksa(daftar);
    const sesuai = h.every((x) => x.n === x.resmi && !x.belum.length && !Object.keys(x.luar).length && !x.opsi);
    box.innerHTML = `<summary><b>Pemeriksaan kisi-kisi (${DASAR}):</b> ${sesuai ? '✔ sesuai' : '⚠ ada catatan, klik untuk melihat'}</summary>` + h.map((x) => {
      const luar = Object.keys(x.luar);
      return `<div style="margin:.5rem 0;font-size:.85rem"><b>${x.st}</b>: ${x.n} soal (SKD resmi ${x.resmi})${x.n === x.resmi ? ' ✔' : ''}
        ${x.belum.length ? `<br>Materi yang belum ada soalnya: ${x.belum.map(esc).join(', ')}` : '<br>Semua materi terwakili.'}
        ${luar.length ? `<br>Topik di luar kisi-kisi: ${luar.map((k) => esc(k) + ' (' + x.luar[k] + ')').join('; ')}` : ''}
        ${x.opsi ? `<br>${x.opsi} soal TKP tidak memiliki 5 pilihan.` : ''}</div>`;
    }).join('') + '<p class="subtitle">Keputusan menteri tidak menetapkan jumlah soal per materi. Pemeriksaan ini hanya keterangan; paket tetap bisa disimpan.</p>';
  }

  // Pilihan Topik mengikuti subtes yang dipilih (tetap boleh mengetik sendiri).
  function isiPilihanTopik() {
    const inp = $('soal-topik'), sel = $('soal-subtes'); if (!inp) return;
    let dl = $('dl-kisi');
    if (!dl) { dl = document.createElement('datalist'); dl.id = 'dl-kisi'; inp.parentNode.appendChild(dl); inp.setAttribute('list', 'dl-kisi'); inp.placeholder = 'Pilih atau ketik materi sesuai kisi-kisi'; }
    const st = sel && KISI[sel.value] ? [sel.value] : ['TWK', 'TIU', 'TKP'];
    dl.innerHTML = st.flatMap((k) => KISI[k]).map((x) => `<option value="${esc(x[0])}"></option>`).join('');
  }

  document.addEventListener('focusin', (e) => { if (e.target && e.target.id === 'soal-topik') isiPilihanTopik(); });
  document.addEventListener('change', (e) => { if (e.target && e.target.id === 'soal-subtes') isiPilihanTopik(); });
  if (typeof Guru !== 'undefined' && Guru.hitungPilihSkd) {
    const asli = Guru.hitungPilihSkd;
    Guru.hitungPilihSkd = function () { const r = asli.apply(this, arguments); tampilkan(); return r; };
  }
  return { KISI, cocok, periksa, tampilkan, isiPilihanTopik };
})();
window.Kisi = Kisi;
