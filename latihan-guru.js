'use strict';
// Menu guru "Latihan Siswa": satu baris per peserta per simulasi (percobaan latihan saja).
const LatihanGuru = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml_(String(s == null ? '' : s));
  let data = [];
  async function muat() {
    $('lg-isi').innerHTML = '<p class="subtitle">Memuat...</p>';
    const res = await api('getRekapLatihan', { guruId: state.user && state.user.id });
    if (!res || !res.ok) { $('lg-isi').innerHTML = `<p class="subtitle">${esc((res && res.error) || 'Gagal memuat data latihan.')}</p>`; return; }
    data = res.data || [];
    isi('lg-ujian', 'Semua simulasi', data.map((r) => [r.ujianId, r.judul]));
    isi('lg-kelas', 'Semua kelas', data.map((r) => [r.kelas, r.kelas]));
    render();
  }
  function isi(id, semua, pasangan) {
    const lama = $(id).value, peta = new Map(pasangan);
    $(id).innerHTML = `<option value="">${semua}</option>` + [...peta].map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
    $(id).value = peta.has(lama) ? lama : '';
  }
  function render() {
    const u = $('lg-ujian').value, k = $('lg-kelas').value, grup = new Map();
    data.filter((r) => (!u || r.ujianId === u) && (!k || r.kelas === k))
      .sort((a, b) => new Date(a.waktu) - new Date(b.waktu))
      .forEach((r) => { const key = r.siswaId + '|' + r.ujianId; if (!grup.has(key)) grup.set(key, []); grup.get(key).push(r); });
    const baris = [...grup.values()].sort((a, b) => a[0].nama.localeCompare(b[0].nama, 'id'));
    if (!baris.length) { $('lg-isi').innerHTML = '<p class="subtitle">Belum ada percobaan latihan.</p>'; return; }
    $('lg-isi').innerHTML = `<div style="overflow:auto"><table><thead><tr><th>Nama</th><th>Kelas</th><th>Simulasi</th><th>Percobaan</th><th>Pertama</th><th>Terakhir</th><th>Terbaik</th><th>Pelanggaran</th><th>Latihan terakhir</th></tr></thead><tbody>${baris.map((v) => {
      const z = v[v.length - 1];
      return `<tr><td>${esc(z.nama)}</td><td>${esc(z.kelas)}</td><td>${esc(z.judul)}</td><td>${v.length}</td><td>${esc(v[0].total)}</td><td>${esc(z.total)}</td><td><b>${esc(Math.max(...v.map((r) => Number(r.total) || 0)))}</b></td><td>${v.reduce((n, r) => n + (r.pelanggaran || 0), 0)}</td><td>${esc(new Date(z.waktu).toLocaleString('id-ID'))}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }
  if (typeof UI !== 'undefined' && UI && typeof UI.gantiTabGuru === 'function') {
    const _ganti = UI.gantiTabGuru;
    UI.gantiTabGuru = function (tabId) { _ganti.call(UI, tabId); if (tabId === 'tab-latihan-guru') muat(); };
  }
  return { muat, render };
})();
