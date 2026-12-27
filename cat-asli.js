/* ============================================================================
   LAYAR UJIAN mengikuti alur CAT BKN menurut "Buku Panduan CAT" BKN (2018):
   - Jawaban baru tersimpan setelah "Simpan dan Lanjutkan".
   - "Lewatkan Soal Ini" pindah tanpa menyimpan pilihan.
   - Kotak nomor: merah = belum dijawab, hijau = sudah (dengan huruf pilihannya).
   - "Selesai Ujian" baru aktif setelah semua soal dijawab; waktu habis = terkumpul otomatis.
   Dimuat SETELAH skd.js dan SEBELUM peringatan-cepat.js.
   ============================================================================ */
'use strict';
const CatAsli = (function () {
  const $ = (id) => document.getElementById(id);
  const HURUF = 'ABCDEFGH';
  const PER_HALAMAN = 40;
  let draf = null;          // pilihan yang belum disimpan: { kunci, nilai }
  let halaman = 0, soalHalaman = '';

  const soalIni = () => state.soal[state.idxSoal];
  const kunci = (s) => state.sesiId + '|' + s.id;
  const terjawab = (s) => KumpulUI._dijawab(state.jawaban[s.id]);
  const semuaTerjawab = () => state.soal.length > 0 && state.soal.every(terjawab);
  const pilihanTampil = () => { const s = soalIni(); return draf && draf.kunci === kunci(s) ? draf.nilai : state.jawaban[s.id]; };

  function tandaiPilihan() {
    const v = pilihanTampil(), arr = Array.isArray(v) ? v : [v];
    document.querySelectorAll('#question-card .skd-opsi').forEach((e) => e.classList.toggle('selected', arr.indexOf(+e.dataset.opsi) > -1));
    const s = soalIni(), belum = draf && draf.kunci === kunci(s) && JSON.stringify(draf.nilai) !== JSON.stringify(state.jawaban[s.id]);
    $('cat-belum-simpan').textContent = belum ? 'Pilihan belum tersimpan. Tekan Simpan dan Lanjutkan.' : '';
  }
  ExamEngine.pilihJawabanTunggal = function (id, i) { draf = { kunci: kunci(soalIni()), nilai: i }; tandaiPilihan(); };
  ExamEngine.toggleJawabanGanda = function (id, i) {
    const awal = pilihanTampil(), arr = Array.isArray(awal) ? awal.slice() : [], k = arr.indexOf(i);
    if (k === -1) arr.push(i); else arr.splice(k, 1);
    draf = { kunci: kunci(soalIni()), nilai: arr }; tandaiPilihan();
  };

  function pindah() {
    draf = null;
    state.idxSoal = (state.idxSoal + 1) % state.soal.length; // setelah soal terakhir kembali ke nomor 1
    ExamEngine.renderSoal();
    const q = document.querySelector('#ujian-screen .skd-qpanel'); if (q && q.getBoundingClientRect().top < document.querySelector('#ujian-screen .cat-head').getBoundingClientRect().bottom) q.scrollIntoView({ block: 'start' });
  }
  function simpanDanLanjut() {
    if (state.submitting) return;
    const s = soalIni();
    if (draf && draf.kunci === kunci(s)) {
      if (KumpulUI._dijawab(draf.nilai)) state.jawaban[s.id] = draf.nilai; else delete state.jawaban[s.id];
      simpanCacheLokal();
    } else if (!terjawab(s)) { toast('Pilih jawaban dulu, atau tekan Lewatkan Soal Ini.', 'info'); return; }
    pindah();
  }
  function lewati() { if (!state.submitting) pindah(); }
  Siswa.soalBerikutnya = simpanDanLanjut;

  const _render = ExamEngine.renderSoal;
  ExamEngine.renderSoal = function () {
    const s = soalIni();
    if (draf && draf.kunci !== kunci(s)) draf = null;
    _render.apply(this, arguments);
    $('u-nomor').textContent = 'Soal nomor ' + (state.idxSoal + 1);
    $('btn-soal-next').querySelector('span').textContent = 'Simpan dan Lanjutkan';
    $('btn-lewatkan').style.display = '';
    tandaiPilihan();
    const u = state.user || {}, uj = state.ujian || {};
    $('cat-nomor').textContent = u.username || '-';
    const menit = uj.durasiMenit || uj.durasi_menit || uj.durasi;
    $('cat-batas').textContent = menit ? menit + ' menit' : '-';
  };

  ExamEngine.renderGridSoal = function () {
    const total = state.soal.length, s0 = soalIni(); if (!s0) return;
    if (soalHalaman !== kunci(s0)) { soalHalaman = kunci(s0); halaman = Math.floor(state.idxSoal / PER_HALAMAN); }
    const maksHal = Math.max(0, Math.ceil(total / PER_HALAMAN) - 1);
    halaman = Math.min(Math.max(halaman, 0), maksHal);
    let h = '';
    for (let i = halaman * PER_HALAMAN; i < Math.min(total, (halaman + 1) * PER_HALAMAN); i++) {
      const s = state.soal[i], v = state.jawaban[s.id], ada = terjawab(s);
      const huruf = !ada ? '' : (typeof v === 'number' ? HURUF[v] || '' : (Array.isArray(v) && v.every((x) => typeof x === 'number') ? v.map((x) => HURUF[x] || '').sort().join('') : ''));
      h += `<button type="button" class="${ada ? 'answered' : ''}${i === state.idxSoal ? ' current' : ''}" aria-label="Soal ${i + 1}, ${ada ? 'sudah dijawab' + (huruf ? ' ' + huruf : '') : 'belum dijawab'}" onclick="Siswa.lompatKeSoal(${i})"><span>${i + 1}</span><small>${huruf}</small></button>`;
    }
    $('soal-grid').innerHTML = h;
    $('cat-hal').classList.toggle('hidden', maksHal === 0);
    $('cat-hal-teks').textContent = `${halaman * PER_HALAMAN + 1}–${Math.min(total, (halaman + 1) * PER_HALAMAN)} dari ${total}`;
    $('cat-prev').disabled = halaman === 0; $('cat-next').disabled = halaman === maksHal;
    const n = state.soal.filter(terjawab).length;
    const isi = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    isi('cat-jumlah', total); isi('cat-dijawab', n); isi('cat-belum', total - n);
    isi('lg-jawab', n); isi('lg-kosong', total - n); isi('nav-progress-teks', `${n} / ${total}`);
    $('cat-selesai').disabled = !semuaTerjawab();
  };

  function geser(arah) { halaman += arah; ExamEngine.renderGridSoal(); }
  function navigasi() {
    const p = $('skd-navpanel'), badan = p.closest('.skd-exam-body');
    const mati = !p.classList.contains('cat-off');
    p.classList.toggle('cat-off', mati); badan.classList.toggle('cat-nav-off', mati);
    $('cat-onoff').setAttribute('aria-pressed', String(!mati));
  }
  function selesai() {
    if (!semuaTerjawab()) { toast('Selesai Ujian aktif setelah semua soal dijawab.', 'info'); return; }
    draf = null; tandaiPilihan(); KumpulUI.buka();
  }
  const _buka = KumpulUI.buka;
  KumpulUI.buka = function () {
    if (!semuaTerjawab()) return;
    _buka.call(KumpulUI);
    $('kumpul-judul').textContent = 'Selesai Ujian';
  };

  // Halaman sebelum mulai: cocokkan data peserta (seperti halaman biodata CAT).
  const _info = Skd.tampilInfo;
  Skd.tampilInfo = function (i) {
    _info.call(Skd, i);
    const u = state.user || {}, box = $('cat-biodata'); if (!box) return;
    box.innerHTML = [['Nomor peserta', u.username], ['Nama', u.nama], ['Kelas', u.kelas]].map((b) => `<div><small>${b[0]}</small><b>${escapeHtml_(String(b[1] || '-'))}</b></div>`).join('');
  };

  return { simpanDanLanjut, lewati, geser, navigasi, selesai };
})();
