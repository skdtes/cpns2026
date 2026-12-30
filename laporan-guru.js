/* LAPORAN GURU: leaderboard (sembunyikan peserta, cetak, Excel) dan unduh soal yang sering salah. */
'use strict';
const LaporanGuru = (function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => escapeHtml_(String(s == null ? '' : s));
  const teksPilihan = (id) => { const s = $(id); return s && s.selectedIndex >= 0 ? s.options[s.selectedIndex].text : ''; };
  const HEAD = ['Peringkat', 'Nama', 'Kelas', 'TWK', 'TIU', 'TKP', 'Total', 'Waktu', 'Status'];

  // ---------------- leaderboard ----------------
  function htmlTersembunyi(daftar) {
    if (!daftar || !daftar.length) return '';
    return `<details class="lb-hilang" open><summary>Disembunyikan dari ujian ini: ${daftar.length} peserta</summary><ul>${daftar.map((x) =>
      `<li>${esc(x.nama)} <small>(${esc(x.kelas)})</small> <button type="button" class="secondary lb-sembunyi" data-id="${esc(x.siswaId)}" onclick="LaporanGuru.tampilkan(this)">Tampilkan lagi</button></li>`).join('')}</ul></details>`;
  }
  async function atur(tombol, sembunyi) {
    tombol.disabled = true;
    const res = await api('aturLeaderboard', { ujianId: $('lb-ujian').value, pesertaId: tombol.dataset.id, sembunyi });
    if (!res || !res.ok) { tombol.disabled = false; toast((res && res.error) || 'Gagal menyimpan.', 'error'); return; }
    toast(sembunyi ? 'Peserta disembunyikan dari leaderboard ujian ini.' : 'Peserta ditampilkan lagi.', 'success');
    await Guru.muatLeaderboard();
  }
  const sembunyikan = (t) => atur(t, true), tampilkan = (t) => atur(t, false);

  // Data mengikuti pilihan ujian, kelas, dan jumlah yang sedang tampil.
  async function dataLeaderboard() {
    const ujianId = $('lb-ujian').value;
    if (!ujianId) return { error: 'Pilih ujian terlebih dahulu.' };
    const res = await api('getLeaderboard', { ujianId, kelas: $('lb-kelas').value, limit: Number($('lb-limit').value) || 0 });
    if (!res || !res.ok) return { error: (res && res.error) || 'Gagal memuat leaderboard.' };
    if (!res.data.entri.length) return { error: 'Belum ada peserta untuk diunduh.' };
    const rows = res.data.entri.map((x) => [x.peringkat, x.nama, x.kelas, x.twk ?? '', x.tiu ?? '', x.tkp ?? '', x.total, lbWaktu_(x.durasi), x.lulus ? 'Memenuhi' : 'Belum']);
    return { judul: res.data.judul, rows };
  }
  async function cetakLeaderboard() {
    const win = window.open('', '_blank'); // dibuka saat klik agar tidak diblokir
    if (!win) { toast('Izinkan jendela pop-up untuk mencetak.', 'error'); return; }
    const d = await dataLeaderboard();
    if (d.error) { win.close(); toast(d.error, 'error'); return; }
    const sel = [teksPilihan('lb-kelas'), teksPilihan('lb-limit')].join(' · ');
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Leaderboard ${esc(d.judul)}</title><style>body{font:11pt Arial,sans-serif;margin:14mm}h2{margin:0 0 4px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:4px 7px;text-align:left}thead{display:table-header-group}tr{break-inside:avoid}@page{margin:12mm}@media print{body{margin:0}}</style></head><body><h2>Leaderboard — ${esc(d.judul)}</h2><p>${esc(sel)} · dicetak ${esc(new Date().toLocaleString('id-ID'))}</p><table><thead><tr>${HEAD.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${d.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`);
    win.document.close(); win.onload = () => win.print();
  }
  async function unduhLeaderboard() {
    const d = await dataLeaderboard();
    if (d.error) { toast(d.error, 'error'); return; }
    const ok = await unduhXlsxRapi_('leaderboard-' + namaUjianUntukFile_('lb-ujian') + '.xlsx', 'Leaderboard', HEAD, d.rows, [10, 28, 10, 8, 8, 8, 8, 16, 12]);
    if (ok) toast('Excel leaderboard diunduh.', 'success');
  }

  // ---------------- soal yang sering salah ----------------
  // TWK/TIU: diurutkan dari persentase benar terendah (hanya yang pernah tidak benar).
  // TKP tidak punya benar/salah: diurutkan dari yang paling jarang mendapat skor 5.
  async function unduhSering(jenis) {
    const analisis = state.guru._analisisSoal, peserta = state.guru._analisisTotalPeserta || 0;
    if (!$('pilih-ujian-analisis').value || !analisis || !peserta) { toast('Pilih ujian yang sudah dikerjakan peserta terlebih dahulu.', 'error'); return; }
    const win = jenis === 'pdf' ? window.open('', '_blank') : null;
    if (jenis === 'pdf' && !win) { toast('Izinkan jendela pop-up untuk mencetak.', 'error'); return; }
    const batal = (pesan) => { if (win) win.close(); toast(pesan, 'error'); };
    const res = await api('getBankSoal', { guruId: state.user.id });
    if (!res || !res.ok) return batal((res && res.error) || 'Gagal memuat soal.');
    const bank = new Map(res.data.map((s) => [String(s.id), s]));
    const pilih = $('ss-subtes').value, jumlah = Number($('ss-jumlah').value) || 0;
    let daftar = analisis.map((a) => ({ a, s: bank.get(String(a.soalId)) })).filter((x) => {
      if (!x.s || !(Number(x.a.persenBenar) < 100)) return false;
      const sub = skdSubtes_(x.s);
      return pilih ? sub === pilih : sub !== 'TKP';
    }).sort((x, y) => x.a.persenBenar - y.a.persenBenar || x.a.nomor - y.a.nomor);
    if (jumlah) daftar = daftar.slice(0, jumlah);
    if (!daftar.length) return batal('Tidak ada soal yang cocok dengan pilihan ini.');
    const kunci = $('ss-kunci').checked;
    const isi = daftar.map((x, i) => {
      const a = x.a, tkp = skdSubtes_(x.s) === 'TKP';
      const info = tkp ? `Skor 5: ${a.persenBenar}% · skor 1–4: ${a.jumlahSebagianBenar} orang · kosong: ${a.jumlahKosong} orang`
        : `Benar: ${a.persenBenar}% · salah: ${a.jumlahSalah} orang · kosong: ${a.jumlahKosong} orang`;
      return `<p style="margin:0;color:#555"><small>Soal nomor ${a.nomor} pada ujian · ${info}</small></p>` + UnduhSoal.satu(x.s, i + 1, kunci, jenis === 'pdf');
    }).join('');
    const ujian = teksPilihan('pilih-ujian-analisis'), sumber = teksPilihan('sumber-analisis');
    UnduhSoal.keluarkan(jenis, win, `Soal ${pilih === 'TKP' ? 'TKP yang jarang skor 5' : 'yang sering salah'} — ${ujian} (${sumber}, ${peserta} peserta, ${daftar.length} soal)`, isi,
      'Soal_Sering_Salah_' + namaUjianUntukFile_('pilih-ujian-analisis'));
  }
  return { htmlTersembunyi, sembunyikan, tampilkan, cetakLeaderboard, unduhLeaderboard, unduhSering };
})();
