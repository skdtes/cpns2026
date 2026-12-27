/* ============================================================================
   ANTREAN KIRIM dan KUMPUL OTOMATIS.
   - Seperti CAT: setiap "Simpan dan Lanjutkan" langsung mengirim jawaban ke server.
   - Gagal kirim (internet putus, halaman tertutup) diulang otomatis.
   - Panel guru: server mengumpulkan sesi yang waktunya habis tetapi tidak dikirim.
   Dimuat SETELAH cat-asli.js.
   ============================================================================ */
'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const KUNCI = 'cbt_kirim_tertunda';
  const baca = () => { try { const a = JSON.parse(localStorage.getItem(KUNCI) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const tulis = (a) => { try { localStorage.setItem(KUNCI, JSON.stringify(a)); } catch (e) { /* memori penuh: pengiriman langsung tetap berjalan */ } };
  const buang = (sesiId) => tulis(baca().filter((x) => x.sesiId !== sesiId));
  const ujianTampil = () => { const l = $('ujian-screen'); return !!l && !l.classList.contains('hidden'); };

  function tanda(gagal) {
    let e = $('spanduk-belum-simpan');
    if (!gagal) { if (e) e.remove(); return; }
    if (e) return;
    e = document.createElement('div'); e.id = 'spanduk-belum-simpan'; e.setAttribute('role', 'status');
    e.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:99999;background:#b45309;color:#fff;padding:6px 10px;border-radius:8px;font:600 12px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none';
    e.textContent = 'Jawaban belum sampai ke server. Cari sinyal; aplikasi akan mengirim ulang. Waktu ujian tetap berjalan.';
    document.body.appendChild(e);
  }

  // Satu pengiriman pada satu waktu; bila ada perubahan selagi mengirim, kirim sekali lagi.
  let jalan = null, lagi = false;
  ExamEngine.sinkronKeServer = function () {
    if (jalan) { lagi = true; return jalan; }
    jalan = (async () => {
      do {
        lagi = false;
        if (!state.sesiId || state.submitting) break;
        let res = null;
        try { res = await api('simpanJawaban', { sesiId: state.sesiId, jawaban: JSON.stringify(state.jawaban), ragu: JSON.stringify(state.ragu) }); } catch (e) { res = null; }
        const selesai = res && /tidak aktif|waktu ujian sudah habis/i.test(String(res.error || ''));
        tanda(!(res && res.ok) && !selesai && !state.submitting);
      } while (lagi);
    })().finally(() => { jalan = null; });
    return jalan;
  };
  const _simpan = Siswa.soalBerikutnya;
  Siswa.soalBerikutnya = function () {
    const sebelum = JSON.stringify(state.jawaban);
    const r = _simpan.apply(this, arguments);
    if (JSON.stringify(state.jawaban) !== sebelum) ExamEngine.sinkronKeServer();
    return r;
  };

  // Pengumpulan ujian dicatat di perangkat sampai server menerimanya.
  const _submit = ExamEngine.submitUjian;
  ExamEngine.submitUjian = async function (alasan) {
    if (state.submitting || !state.sesiId) return _submit.apply(this, arguments);
    const sesiId = state.sesiId;
    buang(sesiId);
    if (state.user) tulis(baca().concat({ sesiId, userId: String(state.user.id), jawaban: JSON.stringify(state.jawaban) }));
    tanda(false);
    await _submit.apply(this, arguments);
    if (!localStorage.getItem('cbt_cache_' + sesiId)) buang(sesiId); // cadangan hanya dihapus bila server sudah menerima
    else tanda(true);
  };

  let sibuk = false;
  async function kirimUlang() {
    if (sibuk || !state.user || state.user.role !== 'siswa' || navigator.onLine === false) return;
    sibuk = true;
    try {
      let terkirim = 0;
      for (const x of baca().filter((a) => a.userId === String(state.user.id))) {
        if (ujianTampil() && state.sesiId === x.sesiId) continue; // layar ujian sedang mengirim sendiri
        let res = null;
        try { res = await api('submitUjian', { sesiId: x.sesiId, jawaban: x.jawaban, siswaId: state.user.id }); } catch (e) { res = null; }
        if (res && res.ok) { buang(x.sesiId); hapusCacheLokal(x.sesiId); terkirim++; }
        else if (res && /Sesi tidak ditemukan|bukan milik/i.test(String(res.error || ''))) buang(x.sesiId);
      }
      if (terkirim) { tanda(false); toast('Ujian yang tertunda sudah terkirim ke server.', 'success'); }
    } finally { sibuk = false; }
  }
  window.addEventListener('online', () => { kirimUlang(); if (ujianTampil() && $('spanduk-belum-simpan')) ExamEngine.sinkronKeServer(); });
  setInterval(kirimUlang, 20000);
  setTimeout(kirimUlang, 3000);

  // ---------------- Panel guru: kumpul otomatis ----------------
  async function muat() {
    const r = await api('getKumpulOtomatis', {});
    if (!r || !r.ok) { $('ko-status').textContent = 'Status belum bisa dimuat. Pastikan Code.gs versi terbaru sudah di-deploy.'; return; }
    $('ko-menit').value = r.menit;
    $('ko-status').textContent = r.menit ? 'Aktif: sesi dikumpulkan server ' + r.menit + ' menit setelah waktu habis.' : 'Dimatikan.';
  }
  async function simpan() {
    const teks = $('ko-menit').value.trim(), m = Number(teks);
    if (!teks || !Number.isInteger(m) || (m !== 0 && (m < 5 || m > 240))) { toast('Isi 0 (mati) atau 5 sampai 240 menit.', 'error'); return; }
    const r = await api('simpanKumpulOtomatis', { menit: m });
    if (!r || !r.ok) { toast((r && r.error) || 'Gagal menyimpan.', 'error'); return; }
    toast('Pengaturan disimpan.', 'success'); muat();
  }
  async function sekarang() {
    const r = await api('kumpulkanDitinggalSekarang', {});
    if (!r || !r.ok) { toast((r && r.error) || 'Gagal menjalankan.', 'error'); return; }
    toast(r.jumlah ? r.jumlah + ' sesi dikumpulkan.' : 'Tidak ada sesi yang perlu dikumpulkan.', 'success');
  }
  const _tab = UI.gantiTabGuru;
  UI.gantiTabGuru = function (id) {
    const r = _tab.apply(this, arguments);
    if (id === 'tab-pengaturan') muat();
    return r;
  };
  window.KumpulOtomatis = { simpan, sekarang };
})();
