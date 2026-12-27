/* ============================================================================
   KELOLA PESERTA (guru): blokir, token peserta terpilih, nonaktif, sampah,
   data ganda, ganti/arsip kelas, pemeliharaan, jejak materi, tanda tangan
   sertifikat. Juga Laporan PDF analisis materi dan pencatatan jejak materi.
   ============================================================================ */
'use strict';
const Kelola = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml_(String(s == null ? '' : s));
  let D = null;
  const pilih = new Set();
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

  async function muat() {
    const r = await api('getKelola', {});
    if (!r || !r.ok) { $('kl-daftar').innerHTML = `<p class="subtitle">${esc((r && r.error) || 'Gagal memuat.')} Pastikan Code.gs terbaru sudah di-deploy.</p>`; return; }
    D = r;
    const ada = new Set(D.siswa.map((s) => s.id)); Array.from(pilih).forEach((id) => { if (!ada.has(id)) pilih.delete(id); });
    const kelas = Array.from(new Set(D.siswa.map((s) => s.kelas).filter(Boolean))).sort();
    const isi = (id, html) => { const el = $(id), v = el.value; el.innerHTML = html; el.value = v; if (el.selectedIndex < 0) el.selectedIndex = 0; };
    const opsiKelas = kelas.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join('');
    isi('kl-kelas', '<option value="">Semua Kelas</option>' + opsiKelas);
    isi('kl-dari', '<option value="">Pilih kelas</option>' + opsiKelas);
    isi('kl-ujian', '<option value="">Pilih ujian</option>' + D.ujian.map((u) => `<option value="${esc(u.id)}">${esc(u.judul)}</option>`).join(''));
    $('kl-mt').checked = !!D.pemeliharaan.aktif; $('kl-mt-pesan').value = D.pemeliharaan.pesan || '';
    ['nama', 'jabatan', 'kota'].forEach((k) => { $('kl-ttd-' + k).value = D.sertifikat[k] || ''; });
    $('kl-sampah').innerHTML = D.sampah.length ? '<table class="ledger"><thead><tr><th></th><th>Nama</th><th>Kelas</th><th>Username</th></tr></thead><tbody>' +
      D.sampah.map((s) => `<tr><td><input type="checkbox" class="kl-sp" value="${esc(s.id)}" style="width:auto" aria-label="Pilih ${esc(s.nama)}"></td><td>${esc(s.nama)}</td><td>${esc(s.kelas)}</td><td>${esc(s.username)}</td></tr>`).join('') + '</tbody></table>' : '<p class="subtitle">Sampah kosong.</p>';
    $('kl-jejak').innerHTML = D.jejak.length ? D.jejak.map((m) => `<details><summary><b>${esc(m.judul)}</b>: ${m.nama.length} peserta membuka</summary><p class="subtitle">${m.nama.map(esc).join(', ') || 'Belum ada.'}</p></details>`).join('') : '<p class="subtitle">Belum ada materi.</p>';
    infoUjian();
    daftar();
  }

  function tersaring() {
    if (!D) return [];
    const q = norm($('kl-cari').value), k = $('kl-kelas').value, f = $('kl-saring').value;
    const hitung = {}; D.siswa.forEach((s) => { const n = norm(s.nama) + '|' + norm(s.kelas); hitung[n] = (hitung[n] || 0) + 1; });
    return D.siswa.filter((s) => (!k || s.kelas === k) && (!q || norm(s.nama + ' ' + s.username).indexOf(q) > -1) &&
      (!f || (f === 'belum' && !s.pernahIkut) || (f === 'ganda' && hitung[norm(s.nama) + '|' + norm(s.kelas)] > 1) || (f === 'nonaktif' && s.nonaktif) || (f === 'blokir' && s.blokir)))
      .sort((a, b) => norm(a.nama).localeCompare(norm(b.nama)));
  }
  function daftar() {
    const list = tersaring();
    $('kl-info').textContent = `${list.length} tampil · ${pilih.size} dipilih`;
    $('kl-daftar').innerHTML = list.length ? '<table class="ledger"><thead><tr><th></th><th>Nama</th><th>Kelas</th><th>Username</th><th>Keterangan</th></tr></thead><tbody>' + list.map((s) =>
      `<tr><td><input type="checkbox" style="width:auto" aria-label="Pilih ${esc(s.nama)}" value="${esc(s.id)}" ${pilih.has(s.id) ? 'checked' : ''} onchange="Kelola.tandai(this)"></td><td>${esc(s.nama)}</td><td>${esc(s.kelas)}</td><td>${esc(s.username)}</td><td>${[s.blokir ? 'Diblokir' : '', s.nonaktif ? 'Nonaktif' : '', s.pernahIkut ? 'Pernah ikut' : 'Belum pernah ikut'].filter(Boolean).join(' · ')}</td></tr>`).join('') + '</tbody></table>' : '<p class="subtitle">Tidak ada peserta yang cocok.</p>';
  }
  function tandai(el) { if (el.checked) pilih.add(el.value); else pilih.delete(el.value); $('kl-info').textContent = `${tersaring().length} tampil · ${pilih.size} dipilih`; }
  function semua(v) { tersaring().forEach((s) => (v ? pilih.add(s.id) : pilih.delete(s.id))); daftar(); }

  async function kirim(aksi, data, pesan) {
    const r = await api(aksi, data);
    if (!r || !r.ok) { toast((r && r.error) || 'Gagal.', 'error'); return null; }
    toast(typeof pesan === 'function' ? pesan(r) : pesan, 'success'); await muat(); return r;
  }
  const terpilih = () => { if (!pilih.size) toast('Centang peserta dulu.', 'info'); return Array.from(pilih); };
  const yakin = (t) => window.confirm(t);

  async function blokir(aktif) {
    const ids = terpilih(); if (!ids.length) return;
    const alasan = $('kl-alasan').value.trim(), hentikan = aktif && $('kl-henti').checked;
    if (aktif && !alasan) { toast('Isi alasan blokir.', 'info'); return; }
    if (aktif && !yakin(`Blokir ${ids.length} peserta?` + (hentikan ? ' Ujian yang sedang berjalan akan dikumpulkan.' : ''))) return;
    let gagal = 0;
    for (const id of ids) { const r = await api('blokirSiswa', { siswaId: id, aktif, alasan, hentikan }); if (!r || !r.ok) gagal++; }
    toast(gagal ? `${gagal} peserta gagal diproses.` : (aktif ? 'Peserta diblokir.' : 'Blokir dibuka.'), gagal ? 'error' : 'success'); muat();
  }
  function nonaktif(aktif) {
    const ids = terpilih(); if (!ids.length || (aktif && !yakin(`Nonaktifkan ${ids.length} akun? Akun nonaktif tidak bisa login.`))) return;
    kirim('setNonaktif', { ids: JSON.stringify(ids), nonaktif: aktif }, aktif ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.');
  }
  function buang() {
    const ids = terpilih(); if (!ids.length || !yakin(`Pindahkan ${ids.length} akun ke sampah? Bisa dipulihkan.`)) return;
    kirim('sampahSiswa', { ids: JSON.stringify(ids), aksi: 'buang' }, (r) => r.jumlah + ' akun dipindahkan ke sampah.');
  }
  function sampah(aksi) {
    const ids = Array.from(document.querySelectorAll('.kl-sp:checked')).map((c) => c.value);
    if (!ids.length) { toast('Centang akun di sampah dulu.', 'info'); return; }
    if (aksi === 'hapus' && !yakin(`Hapus permanen ${ids.length} akun? Tidak bisa dibatalkan.`)) return;
    kirim('sampahSiswa', { ids: JSON.stringify(ids), aksi }, (r) => r.jumlah + (aksi === 'hapus' ? ' akun dihapus.' : ' akun dipulihkan.') + (r.dilewati ? ` ${r.dilewati} dilewati karena username sudah dipakai.` : ''));
  }
  function susulan(beri) {
    const u = D && D.ujian.find((x) => x.id === $('kl-ujian').value); if (!u) { toast('Pilih ujian dulu.', 'info'); return; }
    const ids = terpilih(); if (!ids.length) return;
    const set = new Set(u.izin); ids.forEach((id) => (beri ? set.add(id) : set.delete(id)));
    kirim('simpanIzinSiswa', { ujianId: u.id, ids: JSON.stringify(Array.from(set)) }, beri ? 'Token diaktifkan untuk peserta terpilih.' : 'Izin dicabut.');
  }
  function infoUjian() {
    const u = D && D.ujian.find((x) => x.id === $('kl-ujian').value);
    $('kl-ujian-info').textContent = u ? `${u.izin.length} peserta punya izin khusus. ${u.semuaKelas ? 'Catatan: token ujian ini masih aktif untuk SEMUA kelas; batasi dulu di Kelola Ujian bila hanya peserta tertentu yang boleh.' : 'Token ujian ini dibatasi per kelas.'}` : '';
  }
  function gantiKelas(arsip) {
    const dari = $('kl-dari').value; if (!dari) { toast('Pilih kelas asal.', 'info'); return; }
    const ke = arsip ? `Arsip ${new Date().getFullYear()} - ${dari}` : $('kl-ke').value.trim();
    if (!ke) { toast('Isi nama kelas baru.', 'info'); return; }
    const gabung = D.siswa.some((s) => norm(s.kelas) === norm(ke) && norm(ke) !== norm(dari));
    if (!yakin(`Ubah kelas "${dari}" menjadi "${ke}"?` + (gabung ? ' Kelas tujuan sudah berisi peserta, keduanya akan tergabung.' : '') + (arsip ? ' Akun kelas ini juga dinonaktifkan.' : ''))) return;
    kirim('ubahKelas', { dari, ke, nonaktif: !!arsip }, (r) => r.jumlah + ' peserta dipindahkan.');
  }
  const pemeliharaan = () => kirim('simpanPemeliharaan', { aktif: $('kl-mt').checked, pesan: $('kl-mt-pesan').value.trim() }, 'Pengaturan pemeliharaan disimpan.');
  const sertifikat = () => kirim('simpanSertifikat', { nama: $('kl-ttd-nama').value.trim(), jabatan: $('kl-ttd-jabatan').value.trim(), kota: $('kl-ttd-kota').value.trim() }, 'Tanda tangan sertifikat disimpan.');

  function buka() { UI.gantiTabGuru('tab-kelola'); }
  const _tab = UI.gantiTabGuru;
  UI.gantiTabGuru = function (id) { const r = _tab.apply(this, arguments); if (id === 'tab-kelola') muat(); return r; };

  // ---------------- Laporan PDF analisis materi ----------------
  async function laporanMateri() {
    const kelas = $('materi-kelas').value, sid = $('materi-siswa').value, ujianId = $('materi-ujian').value || '';
    const r = await api('getDaftarSiswa', {});
    const list = ((r && r.data) || []).filter((s) => (sid ? s.id === sid : !kelas || s.kelas === kelas));
    if (!list.length) { toast('Tidak ada peserta untuk dilaporkan.', 'info'); return; }
    toast(`Menyusun laporan ${list.length} peserta...`);
    const hasil = []; let gagal = 0;
    for (const s of list) {
      const a = await api('getAnalisisMateri', { siswaId: s.id, ujianId });
      if (!a || !a.ok) { gagal++; continue; }
      if (a.simulasi) hasil.push({ s, a });
    }
    if (!hasil.length) { toast(gagal ? 'Analisis gagal dimuat.' : 'Belum ada simulasi resmi yang selesai.', 'info'); return; }
    const html = hasil.map(({ s, a }, i) => {
      const t = a.topik.slice().sort((x, y) => x.persen - y.persen), lemah = t.filter((x) => x.persen < 70).slice(0, 5);
      return `<section style="${i ? 'break-before:page;' : ''}font-size:11pt"><h2>Laporan Analisis Materi SKD (simulasi latihan)</h2><p><b>${esc(s.nama)}</b> · ${esc(s.kelas || '-')} · ${a.simulasi} simulasi</p>
        <table style="width:100%;border-collapse:collapse" border="1" cellpadding="5"><thead><tr><th>Subtes</th><th>Materi</th><th>Skor</th><th>Capaian</th></tr></thead><tbody>${t.map((x) => `<tr><td>${esc(x.subtes)}</td><td>${esc(x.topik || '(tanpa topik)')}</td><td>${x.skor} / ${x.maks}</td><td>${x.persen}%</td></tr>`).join('')}</tbody></table>
        <p><b>Perlu dipelajari lagi:</b> ${lemah.length ? lemah.map((x) => esc(x.topik || '(tanpa topik)') + ' (' + esc(x.subtes) + ')').join(', ') : 'semua materi sudah 70% ke atas.'}</p></section>`;
    }).join('');
    Guru._cetakArea_(html, 'Laporan Analisis Materi');
    if (gagal) toast(gagal + ' peserta tidak termuat.', 'error');
  }

  // ---------------- Jejak materi (peserta membuka / mengunduh) ----------------
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-materi]');
    if (el && state.user && state.user.role === 'siswa') api('catatMateri', { siswaId: state.user.id, materiId: el.dataset.materi });
  }, true);

  return { muat, daftar, tandai, semua, blokir, nonaktif, buang, sampah, susulan, infoUjian, gantiKelas, pemeliharaan, sertifikat, buka, laporanMateri };
})();
