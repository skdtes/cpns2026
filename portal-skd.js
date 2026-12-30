/* ============================================================================
   PORTAL PESERTA bergaya CBT TKA untuk SKD CPNS: menu samping, Dashboard, Ujian Saya,
   Simulasi Selesai, Latihan, Grafik Perkembangan, Riwayat, Leaderboard, Analisis Materi,
   Sertifikat. Data dari aksi server yang sudah ada. Dimuat SETELAH skd.js.
   ============================================================================ */
'use strict';
const PortalSkd = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml_(String(s == null ? '' : s));
  const MENU = [
    ['dashboard', 'Dashboard', 'fa-gauge-high', 'Beranda'],
    ['ujianku', 'Ujian Saya', 'fa-list-check', 'Ujianku'],
    ['selesai', 'Simulasi Selesai', 'fa-circle-check', 'Selesai'],
    ['latihan', 'Latihan', 'fa-graduation-cap', 'Latihan'],
    ['materi', 'Materi Belajar', 'fa-book-open', 'Materi'],
    ['grafik', 'Grafik Perkembangan', 'fa-chart-line', 'Grafik'],
    ['riwayat', 'Riwayat Simulasi', 'fa-clock-rotate-left', 'Riwayat'],
    ['leaderboard', 'Leaderboard', 'fa-trophy', 'Peringkat'],
    ['analisis', 'Analisis Materi', 'fa-magnifying-glass-chart', 'Analisis']
  ];
  const PROFIL = ['profil', 'Profil Saya']; // tidak tampil di menu; dibuka dari nama/foto
  const SUB = { twk: { nama: 'TWK', panjang: 'Tes Wawasan Kebangsaan', warna: '#2563eb', ikon: 'fa-flag' },
    tiu: { nama: 'TIU', panjang: 'Tes Intelejensia Umum', warna: '#ea580c', ikon: 'fa-calculator' },
    tkp: { nama: 'TKP', panjang: 'Tes Karakteristik Pribadi', warna: '#7c3aed', ikon: 'fa-user-check' } };
  const KUNCI = ['twk', 'tiu', 'tkp'];
  const PS = { view: 'dashboard', uid: null, data: null, galat: '', memuat: false, waktu: 0, seri: { total: true, twk: true, tiu: true, tkp: true, kelas: true }, cari: '', foto: '', materi: null, materiGalat: '', materiSaring: '', lbUjian: '', lbScope: 'kelas', nomor: 0 };

  const num1 = (v) => (v === null || v === undefined || v === '') ? '–' : (Math.round(Number(v) * 10) / 10).toLocaleString('id-ID');
  const tgl = (v) => { const d = new Date(v); return isNaN(d) ? '–' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
  const jam = (v) => { const d = new Date(v); return isNaN(d) ? '' : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); };
  const inisial = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join('').toUpperCase() || '?';
  const namaSapa = (n) => { const k = String(n || '').trim().split(/\s+/)[0] || 'Peserta'; return k.charAt(0).toUpperCase() + k.slice(1).toLowerCase(); };
  const badge = (lulus) => lulus ? '<span class="sw-st lulus">Lulus</span>' : '<span class="sw-st remedial">Belum lulus</span>';
  const kosong = (ikon, teks, tombol) => `<div class="sw-card sw-kosong"><i class="fa-solid ${ikon}"></i>${teks}${tombol ? '<br><br>' + tombol : ''}</div>`;
  const tombolMulai = '<button type="button" class="sw-btn solid" onclick="PortalSkd.buka(\'ujianku\')"><i class="fa-solid fa-play"></i> Mulai Simulasi</button>';
  const kpi = (ikon, warna, label, nilai, ket) => `<div class="sw-card sw-kpi"><span class="sw-ki" style="--k:${warna}"><i class="fa-solid ${ikon}"></i></span><div><small>${label}</small><b>${nilai}</b><em>${ket || '&nbsp;'}</em></div></div>`;

  // ---------------- data ----------------
  async function muat(paksa) {
    const u = state.user; if (!u || u.role !== 'siswa') return;
    if (PS.uid !== u.id) Object.assign(PS, { uid: u.id, data: null, waktu: 0, foto: '', materi: null, materiSaring: '', memuat: false, lbUjian: '', lbScope: 'kelas', cari: '' });
    if (!paksa && PS.data && Date.now() - PS.waktu < 180000) return;
    const nomor = ++PS.nomor; PS.memuat = true; PS.galat = '';
    let hasil = null;
    api('getFotoProfil', { siswaId: u.id }).then((f) => {
      if (!f || !f.ok || !state.user || state.user.id !== u.id) return;
      const t = MateriFoto.fotoSah(f.thumb) ? f.thumb : '';
      if (t !== PS.foto) { PS.foto = t; menu(); if (PS.view === 'profil') gambar(); }
    }).catch(() => {});
    try {
      const [u1, rw, an] = await Promise.all([api('getUjianSiswa', { siswaId: u.id }), api('getRiwayatSkd', { siswaId: u.id }), api('getAnalisisMateri', { siswaId: u.id })]);
      if (u1 && u1.ok && rw && rw.ok) hasil = { ujian: u1.data || [], riwayat: rw.data || [], topik: (an && an.ok && an.topik) || [] };
      else PS.galat = (u1 && u1.error) || (rw && rw.error) || 'Gagal memuat data.';
    } catch (e) { PS.galat = 'Gagal terhubung ke server.'; }
    if (nomor !== PS.nomor || !state.user || state.user.id !== u.id) return;
    PS.memuat = false;
    if (hasil) { PS.data = hasil; PS.waktu = Date.now(); }
    gambar();
  }

  // ---------------- kerangka ----------------
  function menu() {
    const u = state.user || {};
    $('sw-side').innerHTML = `<div class="sw-prof"><button type="button" class="sw-av" onclick="PortalSkd.buka('profil')" aria-label="Buka profil">${avatar()}</button><div><b>${esc(u.nama || u.username || '-')}</b><small>${u.kelas ? esc(u.kelas) + ' · ' : ''}${esc(u.username || '')}</small></div></div>
      <button type="button" class="sw-burger" aria-expanded="false" onclick="PortalSkd.togelMenu()"><i class="fa-solid fa-bars" aria-hidden="true"></i><b id="sw-burger-judul">Menu</b><span>Menu</span></button>
      <nav class="sw-nav" aria-label="Menu peserta" onclick="if (event.target.closest('button')) PortalSkd.togelMenu(false)">${MENU.map((m) => `<button type="button" data-v="${m[0]}" class="${PS.view === m[0] ? 'on' : ''}" aria-label="${m[1]}" onclick="PortalSkd.buka('${m[0]}')"><i class="fa-solid ${m[2]}"></i><span class="sw-tf">${m[1]}</span><span class="sw-ts">${m[3]}</span></button>`).join('')}
      <button type="button" onclick="Saran.bukaSiswa()" aria-label="Saran"><i class="fa-solid fa-comment-dots"></i><span class="sw-tf">Saran</span><span class="sw-ts">Saran</span></button></nav>
      <div class="sw-extra"><button type="button" class="sw-profil-link${PS.view === 'profil' ? ' on' : ''}" onclick="PortalSkd.buka('profil')"><i class="fa-solid fa-id-card" aria-hidden="true"></i><span>Profil Saya</span></button><button type="button" class="sw-keluar" onclick="PortalSkd.keluar()"><i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i><span>Keluar</span></button></div>
      <button type="button" class="sw-cta" onclick="PortalSkd.buka('ujianku')"><i class="fa-solid fa-play"></i> Mulai Simulasi</button>`;
  }
  function togelMenu(buka) {
    const s = $('sw-side'); if (!s) return;
    const b = s.classList.toggle('buka', buka);
    const t = s.querySelector('.sw-burger'); if (t) t.setAttribute('aria-expanded', String(b));
  }
  const avatar = () => PS.foto ? `<img src="${PS.foto}" alt="">` : esc(inisial((state.user || {}).nama || (state.user || {}).username));
  async function keluar() {
    const ya = await Dialog.konfirmasi({ judul: 'Keluar dari Aplikasi', pesan: 'Apakah Anda yakin ingin keluar dari aplikasi?', tipe: 'warning', teksYa: 'Ya, Keluar', teksBatal: 'Batal' });
    if (ya === true) await Auth.logout();
  }
  function judul(ket) {
    const m = PS.view === 'profil' ? PROFIL : MENU.find((x) => x[0] === PS.view);
    return `<div class="sw-head"><div><h2>${m ? m[1] : ''}</h2>${ket ? `<p>${ket}</p>` : ''}</div><button type="button" class="sw-btn" onclick="PortalSkd.segarkan()"><i class="fa-solid fa-rotate"></i> Segarkan</button></div>`;
  }
  const bungkus = (isi) => `<div class="sw-konten" style="display:grid;gap:1rem">${isi}</div>`;

  function gambar() {
    if (!state.user || state.user.role !== 'siswa') return;
    const isi = $('sw-isi'), daftar = $('sw-ujianku'); if (!isi) return;
    document.querySelectorAll('#sw-side button[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === PS.view));
    const aktif = PS.view === 'profil' ? PROFIL : MENU.find((x) => x[0] === PS.view);
    if ($('sw-burger-judul') && aktif) $('sw-burger-judul').textContent = aktif[1];
    daftar.classList.toggle('hidden', PS.view !== 'ujianku');
    if (PS.view === 'ujianku') { isi.innerHTML = bungkus(judul('Simulasi yang tersedia untuk Anda. Simulasi resmi memerlukan token dari pengawas.')); return; }
    document.querySelectorAll('#sw-side .sw-profil-link').forEach((b) => b.classList.toggle('on', PS.view === 'profil'));
    if (PS.view === 'materi') { vMateri(isi); return; }
    if (PS.view === 'profil') { vProfil(isi); return; }
    if (!PS.data) {
      isi.innerHTML = bungkus(judul('') + (PS.galat ? `<div class="sw-card sw-galat"><i class="fa-solid fa-triangle-exclamation"></i><b>${esc(PS.galat)}</b><br><br><button type="button" class="sw-btn solid" onclick="PortalSkd.segarkan()">Coba lagi</button></div>`
        : '<div class="sw-skel" style="height:120px"></div><div class="sw-skel" style="height:260px"></div>'));
      return;
    }
    ({ dashboard: vDashboard, selesai: vSelesai, latihan: vLatihan, grafik: vGrafik, riwayat: vRiwayat, leaderboard: vLeaderboard, analisis: vAnalisis }[PS.view] || vDashboard)(isi);
  }

  // ---------------- ringkasan ----------------
  function ringkas() {
    const rw = PS.data.riwayat, n = rw.length;
    const terbaik = rw.reduce((a, b) => (!a || b.nilai > a.nilai) ? b : a, null);
    return { n, terbaik, akhir: n ? rw[n - 1] : null, delta: n > 1 ? rw[n - 1].nilai - rw[n - 2].nilai : null,
      rata: n ? rw.reduce((a, b) => a + b.nilai, 0) / n : null, lulus: rw.filter((r) => r.lulus).length };
  }
  const tren = (d) => d === null ? 'Belum ada pembanding' : (d > 0 ? `<i class="fa-solid fa-arrow-trend-up"></i> Naik ${num1(d)}` : (d < 0 ? `<i class="fa-solid fa-arrow-trend-down"></i> Turun ${num1(-d)}` : 'Tetap'));
  function baris(r) {
    return `<div class="sw-row"><span class="sw-ri" style="--c:#326698"><i class="fa-solid fa-file-lines"></i></span><div class="sw-rt"><b>${esc(r.judul)}</b><small>${tgl(r.waktu)}, ${jam(r.waktu)} · TWK ${num1(r.twk)} · TIU ${num1(r.tiu)} · TKP ${num1(r.tkp)}</small></div>${badge(r.lulus)}<span class="sw-rn">${num1(r.nilai)}</span></div>`;
  }
  function lemah() {
    return PS.data.topik.filter((t) => t.persen < 70 && t.topik !== '(Tanpa topik)').sort((a, b) => a.persen - b.persen);
  }
  function htmlPrioritas(list) {
    return `<div class="sw-prio">${list.map((t) => { const w = t.persen < 60 ? '#d6455d' : '#dc8f12'; return `<div class="sw-pi" style="--c:${w}"><div><b>${esc(t.topik)}</b><span class="sw-st ${t.persen < 60 ? 'remedial' : 'netral'}">${Math.round(t.persen)}%</span></div><small>${esc(t.subtes)} · ${Skd.statusMateri(t.persen).s}</small></div>`; }).join('')}</div>`;
  }

  // ---------------- DASHBOARD ----------------
  function vDashboard(isi) {
    const r = ringkas(), u = state.user || {};
    const sapaan = !r.n ? 'Anda belum menyelesaikan simulasi. Mulai simulasi pertama, lalu pantau perkembangan skor dan materi yang perlu diperkuat di sini.'
      : (r.delta === null ? 'Simulasi pertama Anda sudah tercatat. Kerjakan simulasi berikutnya untuk melihat perkembangannya.'
        : (r.delta > 0 ? `Kabar baik! Skor total Anda <b>naik ${num1(r.delta)} poin</b> dari simulasi sebelumnya.` : (r.delta < 0 ? `Skor total Anda <b>turun ${num1(-r.delta)} poin</b>. Cek Analisis Materi untuk tahu bagian yang perlu diperkuat.` : 'Skor total Anda <b>sama</b> dengan simulasi sebelumnya.')));
    const l = lemah().slice(0, 4);
    isi.innerHTML = bungkus(`
      <div class="sw-hero"><small>Dashboard Peserta</small><h3>Halo, ${esc(namaSapa(u.nama || u.username))}! 👋</h3><p>${sapaan}</p>
        <div class="sw-acts"><button type="button" class="sw-btn" onclick="PortalSkd.buka('ujianku')"><i class="fa-solid fa-play"></i> Mulai Simulasi</button>${r.n ? '<button type="button" class="sw-btn ghost" onclick="PortalSkd.buka(\'grafik\')"><i class="fa-solid fa-chart-line"></i> Lihat Grafik</button><button type="button" class="sw-btn ghost" onclick="PortalSkd.buka(\'analisis\')"><i class="fa-solid fa-magnifying-glass-chart"></i> Analisis Materi</button>' : ''}</div></div>
      <div class="sw-kpis">
        ${kpi('fa-circle-check', '#198754', 'Simulasi Selesai', r.n, `${r.lulus} lulus ambang batas`)}
        ${kpi('fa-chart-simple', '#2563eb', 'Rata-rata Skor', num1(r.rata), 'Dari semua simulasi')}
        ${kpi('fa-flag-checkered', '#7c3aed', 'Skor Terakhir', r.akhir ? num1(r.akhir.nilai) : '–', r.akhir ? tren(r.delta) : 'Belum ada')}
        ${kpi('fa-medal', '#dc8f12', 'Skor Tertinggi', r.terbaik ? num1(r.terbaik.nilai) : '–', r.terbaik ? esc(r.terbaik.judul) : 'Belum ada')}
      </div>
      <div class="sw-grid2">
        <div class="sw-card sw-panel"><div class="sw-ph"><h3>Perkembangan Skor</h3><button type="button" class="sw-btn mini" onclick="PortalSkd.buka('grafik')">Selengkapnya</button></div>${r.n ? grafik(['total', 'kelas']) : '<p class="sw-note">Grafik muncul setelah Anda menyelesaikan simulasi.</p>'}</div>
        <div class="sw-card sw-panel"><div class="sw-ph"><h3>Materi yang Perlu Diperkuat</h3><button type="button" class="sw-btn mini" onclick="PortalSkd.buka('analisis')">Analisis</button></div>${l.length ? htmlPrioritas(l) : `<p class="sw-note">${r.n ? 'Tidak ada materi bertopik yang di bawah 70%.' : 'Muncul setelah Anda menyelesaikan simulasi.'}</p>`}</div>
      </div>
      <div class="sw-card sw-panel"><div class="sw-ph"><h3>Simulasi Terbaru</h3><button type="button" class="sw-btn mini" onclick="PortalSkd.buka('riwayat')">Semua riwayat</button></div>${r.n ? `<div class="sw-list">${PS.data.riwayat.slice(-4).reverse().map(baris).join('')}</div>` : '<p class="sw-note">Belum ada simulasi yang diselesaikan.</p>'}</div>`);
  }

  // ---------------- SELESAI ----------------
  function vSelesai(isi) {
    const rw = PS.data.riwayat.slice().reverse();
    const ket = 'Simulasi resmi yang sudah Anda selesaikan beserta skor tiap subtes.';
    if (!rw.length) { isi.innerHTML = bungkus(judul(ket) + kosong('fa-clipboard-check', 'Belum ada simulasi yang diselesaikan.', tombolMulai)); return; }
    const kartu = rw.map((r) => {
      const amb = r.ambang || {}, maks = r.maks || {};
      const sub = KUNCI.map((k) => {
        const s = SUB[k], v = r[k], lolos = !amb[k] || v >= amb[k], p = maks[k] ? Math.max(2, Math.round(v / maks[k] * 100)) : 0;
        if (v === null || v === undefined || maks[k] === 0) return '';
        return `<div class="sw-js"><span class="sw-ri" style="--c:${s.warna}"><i class="fa-solid ${s.ikon}"></i></span><b>${s.nama}</b><small>${amb[k] ? 'Ambang ' + amb[k] + (lolos ? ' · terpenuhi' : ' · belum') : s.panjang}</small><span class="sw-n">${num1(v)}</span><span class="sw-nbar" style="grid-column:2/3"><i class="${lolos ? 'baik' : 'kurang'}" style="width:${p}%"></i></span></div>`;
      }).join('');
      return `<div class="sw-card sw-tc"><div class="sw-tc-h"><div><b>${esc(r.judul)}</b><small>${tgl(r.waktu)} · ${badge(r.lulus)}</small></div><div class="sw-avg"><strong>${num1(r.nilai)}</strong><small>Total</small></div></div>
        <div class="sw-tc-b">${sub}<div style="display:flex;gap:.5rem;flex-wrap:wrap"><button type="button" class="sw-btn mini solid" data-id="${esc(r.sesiId)}" onclick="Skd.lihatHasil(this.dataset.id)"><i class="fa-solid fa-magnifying-glass"></i> Hasil &amp; Pembahasan</button><button type="button" class="sw-btn mini" data-id="${esc(r.sesiId)}" onclick="Skd.sertifikatSesi(this.dataset.id)"><i class="fa-solid fa-award"></i> Sertifikat</button></div>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center"><select aria-label="Isi PDF" style="width:auto;margin:0"><option value="semua">Semua soal</option><option value="salah">Yang salah saja</option></select><button type="button" class="sw-btn mini" data-id="${esc(r.sesiId)}" onclick="PortalSkd.unduh(this)"><i class="fa-solid fa-file-pdf"></i> Unduh PDF Pembahasan</button></div></div></div>`;
    }).join('');
    isi.innerHTML = bungkus(judul(ket) + `<div class="sw-tes">${kartu}</div>`);
  }

  // Lembar soal + pembahasan milik peserta, lewat dialog cetak peramban (pilih "Simpan sebagai PDF").
  // Izin "tampilkan detail / pembahasan" dari guru ditegakkan oleh server.
  async function unduh(tombol) {
    const id = tombol.dataset.id, filter = tombol.parentElement.querySelector('select').value;
    tombol.disabled = true;
    try {
      const res = await api('getDetailJawaban', { sesiId: id, siswaId: state.user.id });
      if (!res || !res.ok) { toast((res && res.error) || 'Detail jawaban belum dapat dimuat.', 'error'); return; }
      const items = res.items || [];
      if (!items.length || (filter === 'salah' && items.every((x) => x.status === 'benar'))) { toast(items.length ? 'Tidak ada jawaban yang salah.' : 'Belum ada soal untuk dicetak.', 'info'); return; }
      const u = state.user, rekap = { sesiId: id, nama: u.nama || u.username, kelas: u.kelas || '', nilai: res.nilai, lulus: res.lulus, skd: res.skd, selesai: (PS.data.riwayat.find((x) => x.sesiId === id) || {}).waktu };
      const html = Guru._htmlLembarSiswa_(rekap, items, filter, res.judulUjian, { kop: true, siswa: true })
        .replace('Laporan Evaluasi Jawaban Siswa', 'Jawaban dan Pembahasan').replace('nomor pada lembar siswa ini', 'nomor soal')
        .replace('>Remedial<', '>Belum lulus<').replace('Semua jawaban siswa ini benar', 'Semua jawaban benar');
      await Guru._cetakArea_(html, ['Pembahasan', res.judulUjian, rekap.nama].filter(Boolean).join(' - '));
    } catch (e) { toast('Gagal menyiapkan PDF.', 'error'); } finally { tombol.disabled = false; }
  }

  // ---------------- LATIHAN ----------------
  function vLatihan(isi) {
    const list = PS.data.ujian.map((s, i) => ({ s, i })).filter((x) => x.s.bolehUlang || x.s.latihanBerjalan || (x.s.latihan || []).length);
    const ket = 'Kerjakan ulang simulasi yang sudah Anda selesaikan. Nilai latihan tidak masuk rekap, leaderboard, maupun grafik perkembangan.';
    if (!list.length) { isi.innerHTML = bungkus(judul(ket) + kosong('fa-graduation-cap', 'Belum ada latihan. Latihan tersedia setelah Anda menyelesaikan simulasi yang diizinkan guru untuk diulang.')); return; }
    isi.innerHTML = bungkus(judul(ket) + `<div class="sw-tes">${list.map(({ s }) => {
      const riw = (s.latihan || []).slice().reverse();
      const tombol = (s.bolehUlang || s.latihanBerjalan) ? `<button type="button" class="sw-btn mini solid" data-id="${esc(s.id)}" onclick="PortalSkd.latihan(this.dataset.id)"><i class="fa-solid fa-rotate-right"></i> ${s.latihanBerjalan ? 'Lanjutkan Latihan' : 'Mulai Latihan'}</button>` : '';
      return `<div class="sw-card sw-tc"><div class="sw-tc-h"><div><b>${esc(s.judul)}</b><small>${s.totalSoal} soal · ${riw.length} kali latihan</small></div></div><div class="sw-tc-b">${riw.slice(0, 8).map((r) => `<div class="sw-row"><div class="sw-rt"><b>${tgl(r.waktu)}, ${jam(r.waktu)}</b><small>TWK ${num1(r.twk)} · TIU ${num1(r.tiu)} · TKP ${num1(r.tkp)}</small></div><span class="sw-rn">${num1(r.total)}</span><button type="button" class="sw-btn mini" data-id="${esc(r.sesiId)}" onclick="Skd.lihatHasil(this.dataset.id)">Hasil</button></div>`).join('')}<div>${tombol}</div></div></div>`;
    }).join('')}</div>`);
  }
  // Skd.mulaiLatihan memakai daftar simulasi milik skd.js, jadi daftar itu dimuat dulu.
  async function latihan(id) {
    let i = Skd.daftarSimulasi().findIndex((s) => s.id === id);
    if (i < 0) { await Skd.muatDaftar(); i = Skd.daftarSimulasi().findIndex((s) => s.id === id); }
    if (i < 0) { toast('Latihan ini sudah tidak tersedia.', 'error'); return; }
    PS.waktu = 0;
    await Skd.mulaiLatihan(i);
  }

  // ---------------- GRAFIK ----------------
  function seriData() {
    const rw = PS.data.riwayat;
    return {
      total: { nama: 'Total', warna: '#0f766e', data: rw.map((r) => r.nilai) },
      twk: { nama: 'TWK', warna: SUB.twk.warna, data: rw.map((r) => r.twk) },
      tiu: { nama: 'TIU', warna: SUB.tiu.warna, data: rw.map((r) => r.tiu) },
      tkp: { nama: 'TKP', warna: SUB.tkp.warna, data: rw.map((r) => r.tkp) },
      kelas: { nama: 'Rata-rata kelas (total)', warna: '#94a3b8', data: rw.map((r) => r.rataKelas == null ? null : r.rataKelas) }
    };
  }
  function grafik(kunci) {
    const semua = seriData(), lab = PS.data.riwayat.map((r, i) => 'Tes ' + (i + 1));
    return Skd.grafikGaris(lab, kunci.map((k) => semua[k]).filter((s) => s.data.some((v) => v !== null && v !== undefined)), {});
  }
  function vGrafik(isi) {
    const ket = 'Pantau naik turunnya skor dari simulasi ke simulasi.';
    const rw = PS.data.riwayat;
    if (!rw.length) { isi.innerHTML = bungkus(judul(ket) + kosong('fa-chart-line', 'Grafik muncul setelah Anda menyelesaikan simulasi.', tombolMulai)); return; }
    const semua = seriData(), ada = Object.keys(semua).filter((k) => semua[k].data.some((v) => v !== null && v !== undefined));
    const chips = ada.map((k) => `<button type="button" class="sw-chip${PS.seri[k] ? ' on' : ' off'}" onclick="PortalSkd.seri('${k}')"><span class="sw-dot" style="--c:${semua[k].warna}"></span>${semua[k].nama}</button>`).join('');
    const r = ringkas();
    isi.innerHTML = bungkus(judul(ket) + `<div class="sw-sum">${kpi('fa-arrow-trend-up', '#198754', 'Perubahan Terakhir', r.delta === null ? '–' : (r.delta > 0 ? '+' : '') + num1(r.delta), 'Dibanding simulasi sebelumnya')}${kpi('fa-route', '#2563eb', 'Perubahan Total', r.n < 2 ? '–' : (rw[r.n - 1].nilai > rw[0].nilai ? '+' : '') + num1(rw[r.n - 1].nilai - rw[0].nilai), 'Dari simulasi pertama')}${kpi('fa-medal', '#dc8f12', 'Skor Tertinggi', num1(r.terbaik.nilai), esc(r.terbaik.judul))}</div>
      <div class="sw-card sw-panel"><div class="sw-ph"><h3>Grafik Skor per Simulasi</h3></div><div class="sw-chips">${chips}</div>${grafik(ada.filter((k) => PS.seri[k]))}</div>
      <div class="sw-card sw-panel"><div class="sw-ph"><h3>Rincian Skor</h3></div><div class="sw-wrapt"><table class="sw-t sw-r"><thead><tr><th>Tes</th><th>Simulasi</th><th class="sw-c">TWK</th><th class="sw-c">TIU</th><th class="sw-c">TKP</th><th class="sw-c">Total</th><th class="sw-c">Rata-rata kelas</th></tr></thead><tbody>${rw.map((x, i) => `<tr><td data-l="Tes"><b>Tes ${i + 1}</b></td><td data-l="Simulasi">${esc(x.judul)}</td><td class="sw-c sw-num" data-l="TWK">${num1(x.twk)}</td><td class="sw-c sw-num" data-l="TIU">${num1(x.tiu)}</td><td class="sw-c sw-num" data-l="TKP">${num1(x.tkp)}</td><td class="sw-c sw-num" data-l="Total">${num1(x.nilai)}</td><td class="sw-c" data-l="Rata-rata kelas">${num1(x.rataKelas)}</td></tr>`).join('')}</tbody></table></div></div>`);
  }
  function seri(k) {
    if (PS.seri[k] && Object.keys(PS.seri).filter((x) => PS.seri[x]).length <= 1) return;
    PS.seri[k] = !PS.seri[k]; gambar();
  }

  // ---------------- RIWAYAT ----------------
  function barisRiwayat() {
    const q = PS.cari.trim().toLowerCase();
    return PS.data.riwayat.slice().reverse().filter((r) => !q || String(r.judul).toLowerCase().includes(q)).map((r) => `<tr><td data-l="Tanggal"><b>${tgl(r.waktu)}</b><br><small>${jam(r.waktu)}</small></td><td data-l="Simulasi"><b>${esc(r.judul)}</b></td><td class="sw-c sw-num" data-l="TWK">${num1(r.twk)}</td><td class="sw-c sw-num" data-l="TIU">${num1(r.tiu)}</td><td class="sw-c sw-num" data-l="TKP">${num1(r.tkp)}</td><td class="sw-c sw-num" data-l="Total">${num1(r.nilai)}</td><td data-l="Status">${badge(r.lulus)}</td><td class="sw-c" data-l="Aksi"><button type="button" class="sw-btn mini" data-id="${esc(r.sesiId)}" onclick="Skd.lihatHasil(this.dataset.id)"><i class="fa-solid fa-magnifying-glass"></i> Detail</button></td></tr>`).join('') || '<tr><td colspan="8">Tidak ada yang cocok.</td></tr>';
  }
  function vRiwayat(isi) {
    const ket = 'Catatan simulasi resmi yang sudah Anda selesaikan.';
    if (!PS.data.riwayat.length) { isi.innerHTML = bungkus(judul(ket) + kosong('fa-clock-rotate-left', 'Belum ada riwayat simulasi.', tombolMulai)); return; }
    isi.innerHTML = bungkus(judul(ket) + `<div class="sw-card sw-panel"><div class="sw-chips"><input type="search" id="sw-cari" placeholder="Cari nama simulasi..." value="${esc(PS.cari)}" oninput="PortalSkd.cari(this.value)" autocomplete="off" style="max-width:280px"></div><div class="sw-wrapt"><table class="sw-t sw-r"><thead><tr><th>Tanggal</th><th>Simulasi</th><th class="sw-c">TWK</th><th class="sw-c">TIU</th><th class="sw-c">TKP</th><th class="sw-c">Total</th><th>Status</th><th class="sw-c">Aksi</th></tr></thead><tbody id="sw-r-isi">${barisRiwayat()}</tbody></table></div></div>`);
  }
  function cari(v) { PS.cari = v; const t = $('sw-r-isi'); if (t) t.innerHTML = barisRiwayat(); }

  // ---------------- LEADERBOARD ----------------
  function vLeaderboard(isi) {
    const ket = 'Peringkat 10 besar per simulasi. Urutan saat nilai sama: TKP, TIU, lalu TWK.';
    const unik = []; PS.data.riwayat.slice().reverse().forEach((r) => { if (!unik.some((x) => x.ujianId === r.ujianId)) unik.push(r); });
    if (!unik.length) { isi.innerHTML = bungkus(judul(ket) + kosong('fa-trophy', 'Selesaikan satu simulasi untuk melihat leaderboard.', tombolMulai)); return; }
    if (!unik.some((x) => x.ujianId === PS.lbUjian)) PS.lbUjian = unik[0].ujianId;
    const kelas = (state.user && state.user.kelas) || '';
    const chips = kelas ? [['kelas', kelas], ['semua', 'Semua peserta']].map((c) => `<button type="button" class="sw-chip${PS.lbScope === c[0] ? ' on' : ''}" onclick="PortalSkd.lbScope('${c[0]}')">${esc(c[1])}</button>`).join('') : '';
    isi.innerHTML = bungkus(judul(ket) + `<div class="sw-card sw-panel"><div class="sw-chips">${chips}</div><select class="sw-sel" aria-label="Pilih simulasi" onchange="PortalSkd.lbPilih(this.value)">${unik.map((x) => `<option value="${esc(x.ujianId)}"${x.ujianId === PS.lbUjian ? ' selected' : ''}>${esc(x.judul)}</option>`).join('')}</select></div><div id="sw-lb" style="display:grid;gap:1rem"><div class="sw-skel" style="height:200px"></div></div>`);
    muatLb();
  }
  let lbNomor = 0;
  const lbAv = (e) => `<span class="sw-lbav">${MateriFoto.fotoSah(e.foto) ? `<img src="${e.foto}" alt="">` : esc(inisial(e.nama))}</span>`;
  async function muatLb() {
    const n = ++lbNomor, kelas = (state.user && state.user.kelas) || '';
    let res = null;
    try { res = await api('getLeaderboard', { ujianId: PS.lbUjian, siswaId: state.user.id, limit: 10, kelas: PS.lbScope === 'kelas' ? kelas : '' }); } catch (e) { res = null; }
    const box = $('sw-lb'); if (n !== lbNomor || !box) return;
    if (!res || !res.ok) { box.innerHTML = kosong('fa-triangle-exclamation', 'Leaderboard belum dapat dimuat.'); return; }
    const d = res.data;
    if (d.nonaktif) { box.innerHTML = kosong('fa-eye-slash', 'Leaderboard sedang dinonaktifkan oleh guru.'); return; }
    const top = d.entri || [], me = d.saya;
    const pod = (e) => e ? `<div class="sw-pod g${Math.min(3, e.peringkat)}${e.saya ? ' saya' : ''}" data-p="${Math.min(3, e.peringkat)}"><span class="sw-medal">${e.peringkat}</span>${lbAv(e)}<b class="sw-pn">${esc(e.nama)}</b><small>${esc(e.kelas)}</small><strong>${num1(e.total)}</strong><small>TKP ${num1(e.tkp)} · TIU ${num1(e.tiu)} · TWK ${num1(e.twk)}</small></div>` : '';
    const kartu = me ? `<div class="sw-card sw-me-card"><div class="sw-rank"><div><b>#${me.peringkat}</b><small>Peringkat</small></div></div><div><h3>Peringkat Anda: ${me.peringkat} dari ${d.total}</h3><p>Skor total <b>${num1(me.total)}</b> (TWK ${num1(me.twk)}, TIU ${num1(me.tiu)}, TKP ${num1(me.tkp)}).</p></div></div>` : '';
    const sembunyi = d.disembunyikan ? '<div class="sw-card sw-panel"><p>Nama Anda tidak ditampilkan pada leaderboard simulasi ini oleh guru.</p></div>' : '';
    box.innerHTML = sembunyi + kartu + (top.length ? `<div class="sw-podium">${[top[1], top[0], top[2]].map(pod).join('')}</div>
      <div class="sw-card sw-panel"><div class="sw-wrapt"><table class="sw-t sw-r"><thead><tr><th class="sw-c">Peringkat</th><th>Nama</th><th>Kelas</th><th class="sw-c">TWK</th><th class="sw-c">TIU</th><th class="sw-c">TKP</th><th class="sw-c">Total</th><th>Status</th></tr></thead><tbody>${top.map((e) => `<tr class="${e.saya ? 'sw-me' : ''}"><td class="sw-c sw-num" data-l="Peringkat">${e.peringkat}</td><td data-l="Nama"><span class="sw-lbn">${lbAv(e)}${esc(e.nama)}</span></td><td data-l="Kelas">${esc(e.kelas)}</td><td class="sw-c" data-l="TWK">${num1(e.twk)}</td><td class="sw-c" data-l="TIU">${num1(e.tiu)}</td><td class="sw-c" data-l="TKP">${num1(e.tkp)}</td><td class="sw-c sw-num" data-l="Total">${num1(e.total)}</td><td data-l="Status">${badge(e.lulus)}</td></tr>`).join('')}</tbody></table></div></div>` : kosong('fa-trophy', 'Belum ada data peringkat untuk pilihan ini.'));
  }

  // ---------------- ANALISIS ----------------
  function vAnalisis(isi) {
    const ket = 'Gabungan semua simulasi resmi: materi mana yang masih perlu diperkuat.';
    const topik = PS.data.topik;
    if (!topik.length) { isi.innerHTML = bungkus(judul(ket) + kosong('fa-magnifying-glass-chart', 'Analisis muncul setelah Anda menyelesaikan simulasi dan soal sudah diberi topik oleh guru.')); return; }
    const rings = KUNCI.map((k) => {
      const a = topik.filter((t) => t.subtes === SUB[k].nama); if (!a.length) return '';
      const maks = a.reduce((x, t) => x + t.maks, 0), p = maks ? Math.round(a.reduce((x, t) => x + t.skor, 0) / maks * 100) : 0;
      return kpi(SUB[k].ikon, SUB[k].warna, SUB[k].nama, p + '%', SUB[k].panjang);
    }).join('');
    isi.innerHTML = bungkus(judul(ket) + `<div class="sw-kpis">${rings}</div><div class="sw-card sw-panel">${Skd.htmlAnalisisMateri(topik)}</div>`);
  }

  // ---------------- MATERI BELAJAR ----------------
  async function muatMateri() {
    const u = state.user; if (!u) return;
    let res = null;
    try { res = await api('getMateriSiswa', { siswaId: u.id }); } catch (e) { res = null; }
    if (!state.user || state.user.id !== u.id) return;
    if (res && res.ok) { PS.materi = res.data || []; PS.materiGalat = ''; }
    else { PS.materi = []; PS.materiGalat = MateriFoto.galat(res, 'Materi belum bisa dimuat.'); }
    if (PS.view === 'materi') gambar();
  }
  function vMateri(isi) {
    const ket = 'Bahan bacaan dari guru untuk persiapan SKD.';
    if (PS.materi === null) { isi.innerHTML = bungkus(judul(ket) + '<div class="sw-skel" style="height:200px"></div>'); return; }
    if (PS.materiGalat) { isi.innerHTML = bungkus(judul(ket) + kosong('fa-triangle-exclamation', esc(PS.materiGalat))); return; }
    if (!PS.materi.length) { isi.innerHTML = bungkus(judul(ket) + kosong('fa-book-open', 'Belum ada materi dari guru.')); return; }
    const ada = ['TWK', 'TIU', 'TKP', 'Umum'].filter((s) => PS.materi.some((m) => m.subtes === s));
    if (ada.indexOf(PS.materiSaring) < 0) PS.materiSaring = '';
    const chips = ada.length > 1 ? `<div class="sw-chips">${[''].concat(ada).map((s) => `<button type="button" class="sw-chip${PS.materiSaring === s ? ' on' : ''}" onclick="PortalSkd.materiSaring('${s}')">${s || 'Semua'}</button>`).join('')}</div>` : '';
    const kartu = PS.materi.filter((m) => !PS.materiSaring || m.subtes === PS.materiSaring).map((m) => {
      const t = MateriFoto.tautan(m), warna = (SUB[m.subtes.toLowerCase()] || {}).warna || '#326698';
      const buka = t.lokal ? `<button type="button" class="sw-btn mini solid" data-materi="${esc(m.id)}" data-id="${esc(m.id)}" onclick="PortalSkd.unduhMateri(this.dataset.id)"><i class="fa-solid fa-download"></i> Unduh</button>`
        : `<a class="sw-btn mini solid" data-materi="${esc(m.id)}" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-up-right-from-square"></i> ${m.tipe === 'file' ? 'Buka / Unduh' : 'Buka'}</a>`;
      return `<div class="sw-card sw-tc"><div class="sw-tc-h"><span class="sw-ri" style="--c:${warna}"><i class="fa-solid ${MateriFoto.ikon(m)}"></i></span><div style="flex:1;min-width:0"><b>${esc(m.judul)}</b><small>${esc(m.subtes)} · ${tgl(m.dibuat)}${m.bytes ? ' · ' + MateriFoto.ukuran(m.bytes) : ''}</small></div></div><div class="sw-tc-b">${m.deskripsi ? `<p class="sw-note" style="white-space:pre-line">${esc(m.deskripsi)}</p>` : ''}<div>${buka}</div></div></div>`;
    }).join('');
    isi.innerHTML = bungkus(judul(ket) + chips + `<div class="sw-tes">${kartu}</div>`);
  }
  function materiSaring(s) { PS.materiSaring = s; gambar(); }
  function unduhMateri(id) { const m = (PS.materi || []).find((x) => x.id === id); if (m) MateriFoto.unduhData(m.url, m.namaFile); }

  // ---------------- PROFIL ----------------
  function vProfil(isi) {
    const u = state.user || {};
    const jk = { L: 'Laki-laki', P: 'Perempuan' }[String(u.jenis_kelamin || '').toUpperCase()] || u.jenis_kelamin;
    const baris = (ik, label, v) => `<div class="sw-pf-row"><i class="fa-solid ${ik}" aria-hidden="true"></i><dt>${label}</dt><dd>${v ? esc(v) : '<span class="sw-pf-kosong">Belum diisi</span>'}</dd></div>`;
    isi.innerHTML = bungkus(judul('Data akun dan foto Anda. Data diri hanya bisa diubah oleh guru.') + `
      <div class="sw-card sw-pf-id"><div class="sw-pf-cover"></div><div class="sw-pf-idin"><div class="sw-av sw-pf-besar">${avatar()}</div>
        <div class="sw-pf-nm"><h3>${esc(u.nama || u.username)}</h3><p>${esc(u.kelas || 'Tanpa kelas')}</p>
          <div class="sw-pf-chips"><label class="sw-btn mini solid sw-pf-pilih"><i class="fa-solid fa-camera"></i> ${PS.foto ? 'Ganti Foto' : 'Pasang Foto'}<input type="file" accept="image/*" id="sw-foto" onchange="PortalSkd.pasangFoto(this)"></label>${PS.foto ? '<button type="button" class="sw-btn mini" onclick="PortalSkd.hapusFoto()"><i class="fa-solid fa-trash"></i> Hapus Foto</button>' : ''}</div></div></div></div>
      <div class="sw-card sw-panel sw-pf-panel"><dl class="sw-pf-dl">${baris('fa-user', 'Username', u.username)}${baris('fa-users', 'Kelas', u.kelas)}${baris('fa-hashtag', 'NISN', u.nisn)}${baris('fa-venus-mars', 'Jenis Kelamin', jk)}${baris('fa-location-dot', 'Tempat Lahir', u.tempat_lahir)}${baris('fa-cake-candles', 'Tanggal Lahir', u.tanggal_lahir ? tgl(u.tanggal_lahir) : '')}</dl></div>
      <div class="sw-pf-info"><i class="fa-solid fa-circle-info"></i><span>Foto terlihat oleh guru, dan oleh peserta lain bila Anda masuk 10 besar leaderboard. Pakai foto yang sopan.</span></div>`);
  }
  async function pasangFoto(input) {
    const f = input.files && input.files[0]; input.value = '';
    if (!f || !state.user) return;
    const uid = state.user.id;
    try {
      const thumb = await MateriFoto.kecilkanFoto(f);
      const res = await api('simpanFotoProfil', { siswaId: uid, thumb });
      if (!res || !res.ok) { toast(MateriFoto.galat(res, 'Foto belum tersimpan.'), 'error'); return; }
      if (!state.user || state.user.id !== uid) return;
      PS.foto = thumb; menu(); gambar(); toast('Foto profil tersimpan.', 'success');
    } catch (e) { toast(String((e && e.message) || e), 'error'); }
  }
  async function hapusFoto() {
    const ya = await Dialog.konfirmasi({ judul: 'Hapus Foto', pesan: 'Hapus foto profil Anda?', tipe: 'warning', teksYa: 'Ya, Hapus', teksBatal: 'Batal' });
    if (ya !== true || !state.user) return;
    const res = await api('hapusFotoProfil', { siswaId: state.user.id });
    if (!res || !res.ok) { toast(MateriFoto.galat(res, 'Gagal menghapus foto.'), 'error'); return; }
    PS.foto = ''; menu(); gambar();
  }

  // ---------------- navigasi ----------------
  function buka(v) {
    const u = state.user; if (!u || u.role !== 'siswa') return;
    PS.view = v === 'profil' || MENU.some((m) => m[0] === v) ? v : 'dashboard';
    if (PS.uid !== u.id) Object.assign(PS, { materi: null, foto: '' });
    UI.tampilkan('daftar-screen');
    menu(); gambar(); window.scrollTo(0, 0);
    if (PS.view === 'ujianku') Skd.muatDaftar();
    muat(false);
    if (PS.view === 'materi') muatMateri();
  }
  // Dipakai setelah login dan setelah ujian/latihan: data dimuat ulang.
  function beranda() { PS.waktu = 0; buka(PS.uid === (state.user || {}).id ? PS.view : 'dashboard'); }
  function segarkan() { if (PS.view === 'ujianku') Skd.muatDaftar(); if (PS.view === 'materi') { PS.materi = null; muatMateri(); } muat(true); if (!PS.data) gambar(); }

  // Begitu peserta meninggalkan portal (ujian, hasil, dsb.), data lama dianggap usang.
  const tampilAsli = UI.tampilkan;
  UI.tampilkan = function (id) { if (id !== 'daftar-screen') PS.waktu = 0; return tampilAsli.apply(UI, arguments); };

  return { togelMenu, buka, beranda, segarkan, keluar, unduh, latihan, seri, cari, materiSaring, unduhMateri, pasangFoto, hapusFoto,
    lbPilih: (v) => { PS.lbUjian = v; $('sw-lb').innerHTML = '<div class="sw-skel" style="height:200px"></div>'; muatLb(); },
    lbScope: (v) => { PS.lbScope = v; gambar(); } };
})();
window.PortalSkd = PortalSkd;
