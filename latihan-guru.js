'use strict';
// Menu guru "Latihan Siswa": satu baris per peserta per simulasi (percobaan latihan saja).
const LatihanGuru = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml_(String(s == null ? '' : s));
  let data = [], siswa = [];
  async function muat() {
    $('lg-isi').innerHTML = '<p class="subtitle">Memuat...</p>';
    const res = await api('getRekapLatihan', { guruId: state.user && state.user.id });
    if (!res || !res.ok) { $('lg-isi').innerHTML = `<p class="subtitle">${esc((res && res.error) || 'Gagal memuat data latihan.')}</p>`; return; }
    data = res.data || [];
    const rs = await api('getDaftarSiswa', {});
    siswa = ((rs && rs.ok && rs.data) || []).filter((s) => !s.nonaktif).map((s) => ({ id: String(s.id), nama: s.nama, kelas: String(s.kelas || '').trim() || '-' }));
    isi('lg-ujian', 'Semua simulasi', data.map((r) => [r.ujianId, r.judul]));
    isi('lg-kelas', 'Semua kelas', data.map((r) => [r.kelas, r.kelas]).concat(siswa.map((s) => [s.kelas, s.kelas])).sort((a, b) => a[0].localeCompare(b[0], 'id', { numeric: true })));
    render();
  }
  function isi(id, semua, pasangan) {
    const lama = $(id).value, peta = new Map(pasangan);
    $(id).innerHTML = `<option value="">${semua}</option>` + [...peta].map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
    $(id).value = peta.has(lama) ? lama : '';
  }
  // Satu baris per peserta per simulasi + ringkasan untuk peserta/kelas yang dipilih.
  function hitung() {
    const u = $('lg-ujian').value, k = $('lg-kelas').value, grup = new Map();
    data.filter((r) => (!u || r.ujianId === u) && (!k || r.kelas === k))
      .sort((a, b) => new Date(a.waktu) - new Date(b.waktu))
      .forEach((r) => { const key = r.siswaId + '|' + r.ujianId; if (!grup.has(key)) grup.set(key, []); grup.get(key).push(r); });
    const baris = [...grup.values()].map((v) => {
      const z = v[v.length - 1], terbaik = v.reduce((m, r) => (Number(r.total) || 0) > (Number(m.total) || 0) ? r : m, v[0]);
      return { siswaId: String(z.siswaId), nama: z.nama, kelas: z.kelas, judul: z.judul, kali: v.length, pertama: Number(v[0].total) || 0,
        terakhir: Number(z.total) || 0, terbaik: Number(terbaik.total) || 0, skor: terbaik, naik: (Number(terbaik.total) || 0) - (Number(v[0].total) || 0),
        memenuhi: v.some((r) => r.lulus), langgar: v.reduce((n, r) => n + (r.pelanggaran || 0), 0), waktu: z.waktu };
    }).sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    const sudah = new Set(baris.map((r) => r.siswaId));
    const belum = siswa.filter((s) => (!k || s.kelas === k) && !sudah.has(s.id)).sort((a, b) => a.kelas.localeCompare(b.kelas, 'id', { numeric: true }) || a.nama.localeCompare(b.nama, 'id'));
    return { baris, belum, sudah: sudah.size };
  }
  const rata = (a) => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  const angka = (v) => v === null || v === undefined ? '–' : String(v).replace('.', ',');
  const tanda = (n) => (n > 0 ? '+' : '') + n;
  function ringkasan(h) {
    const b = h.baris, sub = (k) => rata(b.map((r) => r.skor[k]).filter((v) => v !== null && v !== undefined).map(Number));
    const kartu = (label, nilai) => `<div class="lg-kpi"><b>${esc(nilai)}</b><span>${esc(label)}</span></div>`;
    return '<div class="lg-kpis">' +
      kartu('Peserta sudah latihan', h.sudah + ' dari ' + (h.sudah + h.belum.length)) +
      kartu('Total percobaan', b.reduce((n, r) => n + r.kali, 0)) +
      kartu('Rata-rata skor terbaik', angka(rata(b.map((r) => r.terbaik)))) +
      kartu('Rata-rata TWK / TIU / TKP', angka(sub('twk')) + ' / ' + angka(sub('tiu')) + ' / ' + angka(sub('tkp'))) +
      kartu('Pernah memenuhi ambang', b.filter((r) => r.memenuhi).length + ' dari ' + b.length + ' baris') + '</div>';
  }
  function render() {
    const h = hitung(), b = h.baris;
    const tabel = !b.length ? '<p class="subtitle">Belum ada percobaan latihan.</p>'
      : `<div style="overflow:auto"><table><thead><tr><th>Nama</th><th>Kelas</th><th>Simulasi</th><th>Percobaan</th><th>Pertama</th><th>Terakhir</th><th>Terbaik</th><th>Kenaikan</th><th>Pelanggaran</th><th>Latihan terakhir</th></tr></thead><tbody>${b.map((r) =>
        `<tr><td>${esc(r.nama)}</td><td>${esc(r.kelas)}</td><td>${esc(r.judul)}</td><td>${r.kali}</td><td>${r.pertama}</td><td>${r.terakhir}</td><td><b>${r.terbaik}</b></td><td>${tanda(r.naik)}</td><td>${r.langgar}</td><td>${esc(new Date(r.waktu).toLocaleString('id-ID'))}</td></tr>`).join('')}</tbody></table></div>`;
    const belum = !h.belum.length ? '' : `<details class="lg-belum"><summary>Belum latihan: ${h.belum.length} peserta</summary><ol>${h.belum.map((s) => `<li>${esc(s.nama)} <small>(${esc(s.kelas)})</small></li>`).join('')}</ol></details>`;
    $('lg-isi').innerHTML = ringkasan(h) + tabel + belum;
  }
  async function unduh() {
    const h = hitung();
    if (!h.baris.length && !h.belum.length) { toast('Tidak ada data untuk diunduh.', 'error'); return; }
    const rows = h.baris.map((r) => [r.nama, r.kelas, r.judul, r.kali, r.pertama, r.terakhir, r.terbaik, r.naik, r.langgar, new Date(r.waktu).toLocaleString('id-ID')])
      .concat(h.belum.map((s) => [s.nama, s.kelas, 'Belum latihan', 0, '', '', '', '', '', '']));
    const ok = await unduhXlsxRapi_('analisis-latihan.xlsx', 'Analisis Latihan', ['Nama', 'Kelas', 'Simulasi', 'Percobaan', 'Skor Pertama', 'Skor Terakhir', 'Skor Terbaik', 'Kenaikan', 'Pelanggaran', 'Latihan Terakhir'], rows, [28, 10, 30, 11, 12, 13, 12, 10, 12, 20]);
    if (ok) toast('Excel analisis latihan diunduh.', 'success');
  }
  if (typeof UI !== 'undefined' && UI && typeof UI.gantiTabGuru === 'function') {
    const _ganti = UI.gantiTabGuru;
    UI.gantiTabGuru = function (tabId) { _ganti.call(UI, tabId); if (tabId === 'tab-latihan-guru') muat(); };
  }
  return { muat, render, unduh };
})();
