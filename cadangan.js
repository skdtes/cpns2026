/* CADANGAN DATA dan PERKEMBANGAN PESERTA (guru). */
'use strict';
const Cadangan = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml_(String(s == null ? '' : s));

  function simpanFile(isi, nama) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(isi)], { type: 'application/json' }));
    a.download = nama; a.click();
  }
  async function unduh(awalan) {
    const r = await api('unduhCadangan', {});
    if (!r || !r.ok) { toast((r && r.error) || 'Cadangan gagal dibuat.', 'error'); return false; }
    const w = new Date(), dua = (n) => String(n).padStart(2, '0');
    simpanFile(r.cadangan, `${awalan || 'cadangan-cbt-skd'}-${w.getFullYear()}${dua(w.getMonth() + 1)}${dua(w.getDate())}-${dua(w.getHours())}${dua(w.getMinutes())}.json`);
    toast('Cadangan diunduh. Simpan di tempat aman karena berisi password peserta.', 'success');
    return true;
  }
  async function pulihkan(input) {
    const f = input.files && input.files[0]; input.value = '';
    if (!f) return;
    let isi = null; try { isi = JSON.parse(await f.text()); } catch (e) { isi = null; }
    if (!isi || isi.aplikasi !== 'cbt-skd' || !isi.data) { toast('Berkas ini bukan cadangan CBT SKD.', 'error'); return; }
    if (window.prompt(`Data sekarang akan DIGANTI dengan cadangan tanggal ${new Date(isi.dibuat).toLocaleString('id-ID')}.\nAkun guru tidak ikut diganti. Ketik PULIHKAN untuk melanjutkan.`) !== 'PULIHKAN') return;
    if (!(await unduh('sebelum-pemulihan'))) return; // jaring pengaman: data sekarang disimpan dulu
    const r = await api('pulihkanCadangan', { cadangan: JSON.stringify(isi) });
    if (!r || !r.ok) { toast((r && r.error) || 'Pemulihan gagal.', 'error'); return; }
    window.alert('Data berhasil dipulihkan. Halaman akan dimuat ulang.'); location.reload();
  }

  // ---------------- Perkembangan peserta ----------------
  let data = [];
  async function muat() {
    const box = $('pk-isi'); box.textContent = 'Memuat...';
    const r = await api('getPerkembangan', {});
    if (!r || !r.ok) { box.textContent = (r && r.error) || 'Gagal memuat.'; return; }
    data = r.data;
    const kelas = Array.from(new Set(data.map((s) => s.kelas).filter(Boolean))).sort();
    const el = $('pk-kelas'), v = el.value;
    el.innerHTML = '<option value="">Semua Kelas</option>' + kelas.map((k) => `<option value="${esc(k)}">${esc(k)}</option>`).join('');
    el.value = v; if (el.selectedIndex < 0) el.selectedIndex = 0;
    gambar();
  }
  const riwayat = (s) => s.riwayat.filter((x) => !!x.latihan === ($('pk-sumber').value === 'latihan'));
  function arah(r) {
    if (r.length < 2) return { teks: 'Baru 1 kali', selisih: null };
    const d = r[r.length - 1].total - r[r.length - 2].total;
    return { teks: d > 0 ? '▲ naik ' + d : d < 0 ? '▼ turun ' + -d : '● tetap', selisih: d };
  }
  function grafik(r) {
    const W = 600, H = 200, maks = Math.max(550 * (r.some((x) => x.total > 60) ? 1 : 0), ...r.map((x) => x.total), ...r.map((x) => x.batas || 0), 10);
    const x = (i) => 40 + (r.length === 1 ? (W - 60) / 2 : i * (W - 60) / (r.length - 1)), y = (v) => H - 24 - (v / maks) * (H - 44);
    const batas = r[r.length - 1].batas;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik skor total" style="width:100%;max-width:640px;height:auto;color:inherit">
      <line x1="40" y1="${y(0)}" x2="${W - 10}" y2="${y(0)}" stroke="currentColor" opacity=".3"/><text x="4" y="${y(0) + 4}" font-size="11" fill="currentColor">0</text><text x="4" y="${y(maks) + 4}" font-size="11" fill="currentColor">${maks}</text>
      ${batas ? `<line x1="40" y1="${y(batas)}" x2="${W - 10}" y2="${y(batas)}" stroke="#b45309" stroke-dasharray="6 4"/><text x="${W - 10}" y="${y(batas) - 4}" text-anchor="end" font-size="11" fill="#b45309">ambang total ${batas}</text>` : ''}
      <polyline fill="none" stroke="#2563eb" stroke-width="2.5" points="${r.map((p, i) => x(i) + ',' + y(p.total)).join(' ')}"/>
      ${r.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.total)}" r="4" fill="#2563eb"><title>${esc(p.judul)}: ${p.total}</title></circle><text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="11" fill="currentColor">${i + 1}</text>`).join('')}
    </svg>`;
  }
  function gambar() {
    const q = $('pk-cari').value.trim().toLowerCase(), k = $('pk-kelas').value;
    const list = data.filter((s) => (!k || s.kelas === k) && (!q || String(s.nama).toLowerCase().indexOf(q) > -1) && riwayat(s).length)
      .sort((a, b) => String(a.nama).localeCompare(String(b.nama), 'id'));
    $('pk-detail').innerHTML = '';
    $('pk-isi').innerHTML = list.length ? '<table class="ledger"><thead><tr><th>Nama</th><th>Kelas</th><th>Percobaan</th><th>Terakhir</th><th>Terbaik</th><th>Perubahan</th><th></th></tr></thead><tbody>' + list.map((s) => {
      const r = riwayat(s);
      return `<tr><td>${esc(s.nama)}</td><td>${esc(s.kelas)}</td><td>${r.length}</td><td>${r[r.length - 1].total}</td><td>${Math.max(...r.map((x) => x.total))}</td><td>${arah(r).teks}</td><td><button type="button" class="secondary small" data-id="${esc(s.id)}" onclick="Cadangan.detail(this.dataset.id)">Lihat</button></td></tr>`;
    }).join('') + '</tbody></table>' : '<p class="subtitle">Belum ada hasil yang selesai.</p>';
  }
  function detail(id) {
    const s = data.find((x) => x.id === id); if (!s) return;
    const r = riwayat(s), n = (v) => (v == null ? '-' : v);
    $('pk-detail').innerHTML = `<div class="panel"><h3>${esc(s.nama)}</h3><p class="subtitle">Skor total per percobaan, urut dari yang paling lama. Simulasi dengan jumlah soal berbeda tidak bisa dibandingkan langsung.</p>${grafik(r)}
      <table class="ledger"><thead><tr><th>Ke</th><th>Tanggal</th><th>Simulasi</th><th>TWK</th><th>TIU</th><th>TKP</th><th>Total</th><th>Hasil</th></tr></thead><tbody>${r.map((x, i) => `<tr><td>${i + 1}</td><td>${x.waktu ? new Date(x.waktu).toLocaleDateString('id-ID') : '-'}</td><td>${esc(x.judul)}</td><td>${n(x.twk)}</td><td>${n(x.tiu)}</td><td>${n(x.tkp)}</td><td><b>${x.total}</b></td><td>${x.lulus ? 'Memenuhi' : 'Belum'}</td></tr>`).join('')}</tbody></table></div>`;
    $('pk-detail').scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  const _tab = UI.gantiTabGuru;
  UI.gantiTabGuru = function (id) { const r = _tab.apply(this, arguments); if (id === 'tab-perkembangan') muat(); return r; };
  return { unduh, pulihkan, muat, gambar, detail };
})();
