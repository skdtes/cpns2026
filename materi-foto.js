/* ============================================================================
   MATERI BELAJAR (sisi guru) dan FOTO PROFIL (kompres di perangkat + daftar guru).
   Dimuat SETELAH portal-skd.js.
   ============================================================================ */
'use strict';
const MateriFoto = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml_(String(s == null ? '' : s));
  const G = { data: [], foto: [], kelas: [], ubah: null, kunci: '', sibuk: false };
  const MAKS_MB = 8;
  const ukuran = (n) => !n ? '' : (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const fotoSah = (t) => typeof t === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/]+={0,2}$/.test(t);

  // ---------------- bersama ----------------
  // Potong tengah jadi persegi 200px lalu kompres sampai muat di satu sel spreadsheet.
  function kecilkanFoto(file) {
    return new Promise((beres, gagal) => {
      if (!file || !/^image\//.test(file.type)) return gagal(new Error('Pilih file gambar (JPG atau PNG).'));
      if (file.size > 15 * 1048576) return gagal(new Error('Ukuran foto maksimal 15 MB.'));
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const sisi = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
        c.width = c.height = 200;
        const x = c.getContext('2d');
        x.fillStyle = '#fff'; x.fillRect(0, 0, 200, 200);
        x.drawImage(img, (img.naturalWidth - sisi) / 2, (img.naturalHeight - sisi) / 2, sisi, sisi, 0, 0, 200, 200);
        URL.revokeObjectURL(url);
        let q = 0.85, hasil = c.toDataURL('image/jpeg', q);
        while (hasil.length > 44000 && q > 0.3) { q -= 0.1; hasil = c.toDataURL('image/jpeg', q); }
        beres(hasil);
      };
      img.onerror = () => { URL.revokeObjectURL(url); gagal(new Error('Foto tidak bisa dibaca. Pakai JPG atau PNG.')); };
      img.src = url;
    });
  }

  // Mode Lokal menyimpan file sebagai data URL; browser hanya mengizinkannya lewat unduhan.
  function unduhData(url, nama) {
    const bagian = url.split(','), mime = (bagian[0].match(/^data:([^;]+)/) || [])[1] || 'application/octet-stream';
    const bin = atob(bagian[1] || ''), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const b = URL.createObjectURL(new Blob([arr], { type: mime })), a = document.createElement('a');
    a.href = b; a.download = nama || 'materi'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(b), 4000);
  }
  function tautan(m) {
    if (String(m.url).indexOf('data:') === 0) return { url: m.url, lokal: true };
    return { url: /^https?:\/\//i.test(m.url) ? m.url : '#', lokal: false };
  }
  const ikon = (m) => {
    if (m.tipe === 'link') return 'fa-link';
    const e = String(m.namaFile || '').split('.').pop().toLowerCase();
    return { pdf: 'fa-file-pdf', doc: 'fa-file-word', docx: 'fa-file-word', ppt: 'fa-file-powerpoint', pptx: 'fa-file-powerpoint', xls: 'fa-file-excel', xlsx: 'fa-file-excel', jpg: 'fa-file-image', jpeg: 'fa-file-image', png: 'fa-file-image', mp3: 'fa-file-audio', mp4: 'fa-file-video' }[e] || 'fa-file-lines';
  };
  const galat = (res, bawaan) => {
    const e = (res && res.error) || bawaan;
    return /Aksi tidak dikenal/.test(e) ? 'Server belum diperbarui. Guru perlu memasang Code.gs terbaru.' : e;
  };

  // ---------------- guru: materi ----------------
  async function buka() {
    batal();
    $('mb-daftar').innerHTML = '<p class="skd-muted">Memuat...</p>';
    const [m, s] = await Promise.all([api('getMateri', {}), api('getDaftarSiswa', { guruId: state.user.id })]);
    G.kelas = [...new Set(((s && s.data) || []).map((x) => String(x.kelas || '').trim()).filter(Boolean))].sort();
    gambarKelas([]);
    if (!m || !m.ok) { $('mb-daftar').innerHTML = `<p class="skd-muted">${esc(galat(m, 'Materi belum bisa dimuat.'))}</p>`; return; }
    G.data = m.data || [];
    gambarDaftar();
  }
  function gambarKelas(dipilih) {
    const semua = [...new Set(G.kelas.concat(dipilih))];
    $('mb-kelas').innerHTML = semua.length ? semua.map((k) => `<label class="mb-cek"><input type="checkbox" value="${esc(k)}"${dipilih.includes(k) ? ' checked' : ''}> ${esc(k)}</label>`).join('') : '<span class="skd-muted">Belum ada kelas di Data Siswa.</span>';
  }
  function aturForm() {
    const ubah = G.data.find((x) => x.id === G.ubah), tipe = ubah ? ubah.tipe : $('mb-tipe').value;
    $('mb-tipe').disabled = !!ubah;
    $('mb-isi-link').classList.toggle('hidden', tipe !== 'link');
    $('mb-isi-file').classList.toggle('hidden', tipe !== 'file' || !!ubah);
    $('mb-isi-jadwal').classList.toggle('hidden', $('mb-status').value !== 'jadwal');
    $('mb-judul-form').textContent = ubah ? 'Ubah Materi' : 'Tambah Materi';
    $('mb-batal').classList.toggle('hidden', !ubah);
  }
  function batal() {
    G.ubah = null; G.kunci = '';
    ['mb-judul', 'mb-deskripsi', 'mb-url', 'mb-file', 'mb-jadwal'].forEach((i) => { $(i).value = ''; });
    $('mb-subtes').value = 'Umum'; $('mb-tipe').value = 'file'; $('mb-status').value = 'terbit';
    gambarKelas([]); aturForm();
  }
  function ubah(id) {
    const m = G.data.find((x) => x.id === id); if (!m) return;
    G.ubah = id;
    $('mb-judul').value = m.judul; $('mb-deskripsi').value = m.deskripsi || ''; $('mb-subtes').value = m.subtes;
    $('mb-tipe').value = m.tipe; $('mb-url').value = m.tipe === 'link' ? m.url : '';
    $('mb-status').value = m.status; $('mb-jadwal').value = String(m.jadwal || '').replace(' ', 'T');
    gambarKelas(m.kelas || []); aturForm();
    $('mb-judul').focus(); $('mb-judul-form').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  const bacaBase64 = (f) => new Promise((beres, gagal) => { const r = new FileReader(); r.onload = () => beres(String(r.result).split(',')[1] || ''); r.onerror = () => gagal(new Error('File tidak bisa dibaca.')); r.readAsDataURL(f); });

  async function simpan() {
    if (G.sibuk) return;
    const data = {
      id: G.ubah || '', judul: $('mb-judul').value.trim(), deskripsi: $('mb-deskripsi').value.trim(), subtes: $('mb-subtes').value,
      tipe: $('mb-tipe').value, url: $('mb-url').value.trim(), status: $('mb-status').value, jadwal: $('mb-jadwal').value,
      kelas: [...document.querySelectorAll('#mb-kelas input:checked')].map((x) => x.value).join(',')
    };
    if (!data.judul) { toast('Judul materi wajib diisi.', 'error'); return; }
    if (data.status === 'jadwal' && !data.jadwal) { toast('Isi tanggal dan jam terbit.', 'error'); return; }
    G.sibuk = true; $('mb-simpan').disabled = true;
    try {
      if (!data.id && data.tipe === 'file') {
        const f = $('mb-file').files[0];
        if (!f) { toast('Pilih file yang akan diunggah.', 'error'); return; }
        if (f.size > MAKS_MB * 1048576) { toast(`Ukuran file maksimal ${MAKS_MB} MB. Untuk file lebih besar, pakai link Google Drive.`, 'error'); return; }
        data.namaFile = f.name; data.base64 = await bacaBase64(f);
      }
      if (!data.id) { G.kunci = G.kunci || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)); data.kunci = G.kunci; }
      const res = await api('simpanMateri', data);
      if (!res || !res.ok) { toast(galat(res, 'Materi belum tersimpan.'), 'error'); return; }
      toast('Materi tersimpan.', 'success');
      await buka();
    } catch (e) { toast(String((e && e.message) || e), 'error'); } finally { G.sibuk = false; $('mb-simpan').disabled = false; }
  }
  async function hapus(id) {
    const m = G.data.find((x) => x.id === id); if (!m) return;
    const ya = await Dialog.konfirmasi({ judul: 'Hapus Materi', pesan: `Hapus materi "${m.judul}"?${m.tipe === 'file' ? ' File-nya juga dibuang ke Sampah Google Drive.' : ''}`, tipe: 'warning', teksYa: 'Ya, Hapus', teksBatal: 'Batal' });
    if (ya !== true) return;
    const res = await api('hapusMateri', { id });
    if (!res || !res.ok) { toast(galat(res, 'Gagal menghapus.'), 'error'); return; }
    await buka();
  }
  function gambarDaftar() {
    const status = (m) => m.tayang ? '<span class="mb-st ok">Terbit</span>' : (m.status === 'jadwal' ? `<span class="mb-st">Terjadwal ${esc(m.jadwal)}</span>` : '<span class="mb-st">Disembunyikan</span>');
    $('mb-daftar').innerHTML = G.data.length ? G.data.map((m) => {
      const t = tautan(m);
      return `<div class="mb-baris"><i class="fa-solid ${ikon(m)} mb-ikon" aria-hidden="true"></i><div class="mb-teks"><b>${esc(m.judul)}</b><small>${esc(m.subtes)} · ${m.kelas.length ? esc(m.kelas.join(', ')) : 'Semua kelas'}${m.bytes ? ' · ' + ukuran(m.bytes) : ''}</small>${status(m)}</div>
        <div class="mb-aksi">${t.lokal ? `<button type="button" class="secondary small" data-id="${esc(m.id)}" onclick="MateriFoto.unduhGuru(this.dataset.id)">Unduh</button>` : `<a class="mb-link" href="${esc(t.url)}" target="_blank" rel="noopener noreferrer">Buka</a>`}
        <button type="button" class="secondary small" data-id="${esc(m.id)}" onclick="MateriFoto.ubah(this.dataset.id)">Ubah</button><button type="button" class="secondary small" data-id="${esc(m.id)}" onclick="MateriFoto.hapus(this.dataset.id)">Hapus</button></div></div>`;
    }).join('') : '<p class="skd-muted">Belum ada materi.</p>';
  }
  function unduhGuru(id) { const m = G.data.find((x) => x.id === id); if (m) unduhData(m.url, m.namaFile); }

  // ---------------- guru: foto peserta ----------------
  async function muatFoto() {
    const box = $('mb-foto'); box.innerHTML = '<p class="skd-muted">Memuat...</p>';
    const res = await api('getDaftarFoto', {});
    if (!res || !res.ok) { box.innerHTML = `<p class="skd-muted">${esc(galat(res, 'Foto belum bisa dimuat.'))}</p>`; return; }
    G.foto = (res.data || []).filter((x) => fotoSah(x.thumb));
    gambarFoto();
  }
  function gambarFoto() {
    $('mb-foto').innerHTML = G.foto.length ? `<div class="mb-grid">${G.foto.map((x) => `<figure><img src="${x.thumb}" alt="Foto ${esc(x.nama)}"><figcaption><b>${esc(x.nama)}</b><small>${esc(x.kelas)}</small></figcaption><button type="button" class="secondary small" data-id="${esc(x.siswaId)}" onclick="MateriFoto.hapusFoto(this.dataset.id)">Hapus foto</button></figure>`).join('')}</div>` : '<p class="skd-muted">Belum ada peserta yang memasang foto.</p>';
  }
  async function hapusFoto(siswaId) {
    const x = G.foto.find((f) => String(f.siswaId) === String(siswaId)); if (!x) return;
    const ya = await Dialog.konfirmasi({ judul: 'Hapus Foto', pesan: `Hapus foto profil ${x.nama}?`, tipe: 'warning', teksYa: 'Ya, Hapus', teksBatal: 'Batal' });
    if (ya !== true) return;
    const res = await api('hapusFotoProfilGuru', { siswaId });
    if (!res || !res.ok) { toast(galat(res, 'Gagal menghapus foto.'), 'error'); return; }
    await muatFoto();
  }

  const _ganti = UI.gantiTabGuru;
  UI.gantiTabGuru = function (tabId) { _ganti.call(UI, tabId); if (tabId === 'tab-bahan') buka(); };

  return { kecilkanFoto, fotoSah, unduhData, tautan, ikon, ukuran, galat, simpan, batal, ubah, hapus, aturForm, unduhGuru, muatFoto, hapusFoto };
})();
