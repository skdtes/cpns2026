/* UNDUH SOAL dari Bank Soal: cetak (simpan sebagai PDF) atau Word. Hanya untuk guru. */
'use strict';
const UnduhSoal = (function () {
  const $ = (id) => document.getElementById(id);
  const HURUF = 'ABCDEFGH';
  const urai = (t, d) => { try { return JSON.parse(t); } catch (e) { return d; } };
  const absolut = (u) => new URL(u, location.href).href;

  function satu(s, no, denganKunci, rumus) {
    const kunci = urai(s.kunci_json, null), opsi = urai(s.opsi_json, []);
    const gbr = (u) => u ? tagGambarAman_(u, 'g', 'Gambar') : '';
    let h = `<div class="soal"><p><b>${no}. [${escapeHtml_(skdSubtes_(s) || '-')}] ${escapeHtml_(s.topik || '')}</b></p><div>${kontenSoalHtml(s.pertanyaan)}</div>${gbr(s.gambar)}`;
    if (Array.isArray(opsi)) h += '<table class="opsi">' + opsi.map((o, i) => {
      const it = o && typeof o === 'object' ? o : { teks: o || '' };
      const skor = denganKunci && s.tipe === 'tkp' && Array.isArray(kunci) ? ` <i>(skor ${escapeHtml_(String(kunci[i]))})</i>` : '';
      return `<tr><td valign="top">${HURUF[i]}.</td><td>${kontenSoalHtml(it.teks)}${gbr(it.gambar)}${skor}</td></tr>`;
    }).join('') + '</table>';
    if (denganKunci) {
      if (s.tipe !== 'tkp') { const k = Array.isArray(kunci) ? kunci : [kunci]; h += `<p><b>Kunci: ${k.map((i) => HURUF[i] || '-').join(', ')}</b></p>`; }
      if (s.pembahasan) h += `<div><i>Pembahasan:</i> ${kontenSoalHtml(s.pembahasan)}</div>`;
    }
    h += '</div>';
    if (!rumus) return h;
    const d = document.createElement('div'); d.innerHTML = h; renderMatika(d); return d.innerHTML;
  }

  async function unduh(jenis) {
    const win = jenis === 'pdf' ? window.open('', '_blank') : null; // dibuka saat klik agar tidak diblokir
    if (jenis === 'pdf' && !win) { toast('Izinkan jendela pop-up untuk mencetak.', 'error'); return; }
    const r = await api('getBankSoal', { guruId: state.user.id });
    const pilih = $('us-subtes').value, urut = ['TWK', 'TIU', 'TKP'];
    const daftar = ((r && r.ok && r.data) || []).filter((s) => !pilih || skdSubtes_(s) === pilih)
      .sort((a, b) => urut.indexOf(skdSubtes_(a)) - urut.indexOf(skdSubtes_(b)));
    if (!daftar.length) { if (win) win.close(); toast((r && r.error) || 'Tidak ada soal untuk diunduh.', 'error'); return; }
    const judul = 'Soal SKD ' + (pilih || 'TWK, TIU, TKP') + ' (' + daftar.length + ' soal)';
    const isi = daftar.map((s, i) => satu(s, i + 1, $('us-kunci').checked, jenis === 'pdf')).join('');
    keluarkan(jenis, win, judul, isi, 'Soal_SKD_' + (pilih || 'Semua'));
  }
  // Satu pintu keluaran: jendela cetak (PDF) atau berkas Word.
  function keluarkan(jenis, win, judul, isi, namaFile) {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml_(judul)}</title>` +
      (jenis === 'pdf' ? `<link rel="stylesheet" href="${absolut('vendor/katex/katex.min.css')}">` : '') +
      `<style>body{font:11pt/1.45 Arial,sans-serif;margin:14mm}.soal{margin:0 0 14px}img{max-width:100%;max-height:300px;height:auto}table{border-collapse:collapse}.soal table:not(.opsi) td{border:1px solid #888;padding:3px 8px}.opsi td{border:0;padding:1px 6px}@page{margin:12mm}@media print{body{margin:0}.soal{break-inside:avoid}}</style></head>` +
      `<body><h2>${escapeHtml_(judul)}</h2>${isi}</body></html>`;
    if (win) { win.document.write(html); win.document.close(); win.onload = () => win.print(); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff', html], { type: 'application/msword' }));
    a.download = namaFile + '.doc'; a.click();
  }
  return { unduh, satu, keluarkan };
})();
