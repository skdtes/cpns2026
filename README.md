# Simulasi CAT SKD CPNS

Aplikasi latihan **Computer Assisted Test (CAT) Seleksi Kompetensi Dasar (SKD) CPNS** — TWK, TIU, dan TKP — dengan tampilan
peserta meniru CAT BKN. Dibangun di atas mesin CBT sebelumnya (GitHub Pages + Google Apps Script + Google Sheets; Mode Lokal bila `config.js` kosong).

> Aplikasi ini **simulasi latihan**, bukan aplikasi resmi BKN. Logo CAT BKN dipakai sebagai identitas visual simulasi. Sertifikat yang dihasilkan
> bertuliskan "hasil simulasi latihan" dan bukan dokumen resmi.

## v17 — Fitur dari CBT TKA (tahap 1), server tetap Google Apps Script
**Pasang:** (1) Apps Script: ganti isi `Code.gs`, lalu Deploy › Manage deployments › New version. (2) GitHub: unggah berkas yang berubah. Jangan menimpa `config.js`.

**Baru**
* Kunci ujian: layar tetap menyala, wajib layar penuh, alarm saat keluar, screenshot keyboard dicatat, watermark nama.
* Gangguan singkat (notifikasi/telepon, bawaan 8 detik) tidak dihitung; gangguan berulang dihitung.
* Peringatan menjawab terlalu cepat.
* Portal guru: Rekap Keikutsertaan, Pengumuman, Saran & Masukan.
* Pasang di HP (`pwa.js`, `sw.js`).

**Aturan CPNS**
* Leaderboard: nilai total sama diurutkan TKP, TIU, TWK, lalu waktu.
* Preset Dokter dan ABK/Rescuer diberi tanda "aturan lama, cek dulu". Angkanya tidak diubah.

Data lama tidak diubah. Sheet baru `Pengumuman` dan `Saran` dibuat otomatis.


## Memasang / memperbarui
1. **Apps Script:** ganti isi `Code.gs`, lalu *Deploy › Manage deployments › New version*. Kolom baru dibuat otomatis:
   `Ujian.ambang_json` dan `Sesi.skor_json` (sheet lama tetap utuh).
2. **GitHub:** unggah semua isi folder ini **kecuali `config.js`** (berkas itu berisi alamat Apps Script Anda; jangan ditimpa dengan yang kosong).
   Berkas yang dibutuhkan: `index.html`, `app.js`, `skd.js`, `skd.css`, `style.css`, `manifest.json`, `icons/`, `vendor/`.
   Berkas lama `anbk.js`, `anbk.css`, `survei.js`, `survei.css`, dan template survei `.docx` **tidak dipakai lagi**; hapus dari repo.
3. Tekan Ctrl+F5. Di HP, hapus lalu instal ulang aplikasi agar nama dan ikon baru terbaca.

## Penilaian & ambang batas (aturan SKD CPNS)
| Subtes | Soal (resmi) | Skor | Maks | Ambang batas (formasi umum) |
|---|---|---|---|---|
| TWK | 30 | benar 5, salah/kosong 0 | 150 | 65 |
| TIU | 35 | benar 5, salah/kosong 0 | 175 | 80 |
| TKP | 45 | tiap opsi 1–5, kosong 0 | 225 | 166 |
| **Total** | **110** | | **550** | **311** |

* Lulus = **semua** ambang batas terpenuhi (TWK, TIU, TKP, dan total). Durasi resmi 100 menit.
* **Formasi khusus** tersedia sebagai preset di form ujian (hanya TIU minimum + total): Disabilitas/Papua (TIU 60, total 286),
  Cumlaude/Diaspora (TIU 85, total 311), Dokter (TIU 80, total 311), ABK/Rescuer/Pengamat Gunung Api (TIU 70, total 286).
  Semua angka bisa diubah per ujian bila ada keputusan MenPAN-RB yang baru.
* Jumlah soal per subtes tidak dikunci (default 30/35/45, bisa diubah). Urutan di layar peserta selalu **TWK → TIU → TKP**; acak soal hanya di dalam tiap subtes.
* Ujian lama tanpa `ambang_json` tetap memakai nilai persen (kompatibel).

## Alur peserta (mirip CAT BKN)
Login (username, password) → **Daftar Simulasi** → **Info Simulasi** (materi, durasi, passing grade, perhatian penting, input token) →
konfirmasi → **Ujian** (navigasi nomor merah/hijau/kuning, "Simpan dan Lanjutkan", "Lewatkan", "Ragu-ragu", ukuran font) →
**Hasil**: skor TWK/TIU/TKP + ambang batas, skor total, status memenuhi/belum, **analisis materi**, grafik perkembangan,
detail jawaban + pembahasan, dan **Unduh Sertifikat**. **Dashboard** peserta: riwayat simulasi, grafik garis naik/turun, analisis materi gabungan.
Token ujian dan **token per kelas** (aktif/nonaktif per kelas) tetap berlaku.

## Portal guru
Dashboard (grafik garis rata-rata TWK/TIU/TKP/Total per simulasi), Bank Soal, Kelola Ujian, **Pemantauan Peserta**, Rekap Nilai
(TWK/TIU/TKP/Total berwarna terhadap ambang batas + tombol **🎓 Sertifikat**), Analisis Soal, Log Pelanggaran, Data Siswa
(**Cetak Kartu Peserta** gaya kartu peserta CASN: logo, barcode, foto 3×4, QR, PIN), **Analisis Materi** (materi yang kurang per peserta + ringkasan kelas), Pengaturan.

## Format soal & template
* **Kategori** di Bank Soal diberi nama **TWK**, **TIU**, **TKP** (boleh memuat kata itu, mis. "Soal TIU"). **Sub-kategori** = paket/try out. **Topik** = materi (dipakai analisis materi).
* Template Word/Excel (menu Kelola Soal › Unduh Template) memakai kolom: Kategori, Topik, Tipe, Pertanyaan, Gambar, Opsi A–E, Kunci, Bobot, Kesulitan, Pembahasan.
  * **Tipe PG** (TWK/TIU): Kunci satu huruf.
  * **Tipe TKP**: kolom Kunci = skor tiap opsi berurutan A..E, mis. `5,4,3,2,1`.
  * **Tipe Kecukupan** (soal Kecukupan Data TIU): lima pilihan baku terisi otomatis; isi Pertanyaan (+ PERNYATAAN 1 & 2) dan Kunci A–E.
  * **Soal bertabel** (Pola Bilangan, tabel X–Y, dll.): pada Word, buat/tempel **tabel di dalam sel Pertanyaan**; tabel ikut terbaca dan tampil di layar peserta. Gambar boleh di kolom Gambar.
* `Contoh_Soal_SKD_Format_CBT.docx` berisi 11 soal contoh (3 TWK, 5 TIU termasuk 2 Kecukupan Data bertabel, 3 TKP) yang siap diimpor untuk uji coba.
* Soal tipe lain (checkbox, jodohkan, dll.) tidak lagi ditawarkan di tab Kelola Soal; data lama tidak dihapus.

## Rumus matematika
Rumus tampil rapi (KaTeX, dibundel lokal di `vendor/katex/` sehingga tetap jalan walau CDN lambat) di layar ujian, pratinjau, detail jawaban, dan pembahasan.
* **Word (.docx):** cukup *Insert › Equation*; otomatis dikonversi saat impor.
* **Excel (.xlsx) / ketik manual:** apit rumus dengan `$ ... $` (LaTeX), mis. `$\frac{1}{2}$`, `$x^{2}$`, `$\sqrt{49}$`. Rumus besar di baris sendiri: `$$ ... $$`.
  Template Excel punya sheet kedua **"Petunjuk Rumus"** berisi contoh siap salin. Tanda `<` dan `>` di dalam rumus aman dipakai.
* **Form Tambah Soal:** tombol **RUMUS Σ** membuka kotak rumus dengan pratinjau langsung dan tombol simbol (pecahan, pangkat, akar, ≤ ≥ ≠, π, ∑, ∫, log, dst). Klik 2× pada rumus di kotak editor untuk mengubahnya.
* Pemasangan: unggah juga folder `vendor/` ke GitHub.

## Impor satu file campuran TWK + TIU + TKP
Kolom **Kategori** di file (TWK / TIU / TKP) kini dipakai per baris saat impor, jadi satu file 110 soal bisa diimpor sekali jalan dari halaman kategori mana pun; tiap baris masuk ke kategori TWK, TIU, atau TKP-nya. Baris dengan kategori lain mengikuti mapel yang sedang dibuka. Form ujian juga menampilkan kategori soal yang tidak terhitung (namanya tak memuat TWK/TIU/TKP).

## Keterangan jumlah soal (TWK/TIU/TKP) pada ujian
* Di form ujian muncul panel **Diminta / Tersedia / Terpilih** per subtes, merah bila soal di Bank Soal kurang dari jumlah yang diminta.
* Saat **Simpan Ujian** dengan jumlah soal kurang, muncul konfirmasi (*Tetap Simpan* / *Kembali & Perbaiki*).
* Jumlah yang diminta ikut tersimpan di `ambang_json` (tanpa perubahan kolom/`Code.gs`), sehingga **Kelola Ujian** punya kolom **Komposisi Soal** (mis. `TIU 30 / 35 — kurang 5`), termasuk menandai soal yang sudah dihapus dari Bank Soal.
* Ujian lama (belum menyimpan jumlah yang diminta) cukup dibuka lewat **Ubah** lalu **Simpan** sekali.

## Perbaikan Code.gs (v6)
Peserta pertama yang menekan *Mulai Ujian* mendapat galat "Jumlah baris dalam rentang setidaknya harus 1" bila sheet Sesi masih kosong. `findRowIndexById_` kini aman untuk sheet yang hanya berisi baris judul. **Ganti isi `Code.gs` lalu Deploy › Manage deployments › New version.**

## Tampilan layar ujian (v7)
Header navy, panel navigasi & kartu soal lebih rapi, bilah tombol menempel di dasar layar, watermark guru tidak lagi menimpa header. Kontrol **Ukuran teks** (A− / persen / A+) kini mengubah seluruh isi soal: pertanyaan, pilihan jawaban, rumus, dan tabel (85%–175%, tersimpan di perangkat).

## Perbaikan v8
Overlay "Jawaban Terkirim — Menyiapkan hasil" kini ditutup otomatis saat layar hasil tampil (dulu macet menutupi hasil).

## Cetak sertifikat (v9)
Sertifikat dicetak/disimpan PDF pada kertas **A4 landscape tanpa margin** (dulu keluar sebagai A4 potret dan hanya mengisi separuh halaman karena aturan cetak detail jawaban menimpanya). Isi sertifikat juga dipusatkan secara vertikal. Di jendela cetak Chrome, biarkan *Margins: Default/None* dan *Layout: Landscape* otomatis terpilih.

## Pecahan otomatis (v10)
Teks pecahan biasa seperti `1/15` atau `2/30` di soal, opsi, dan pembahasan otomatis tampil sebagai **pecahan asli** (pembilang di atas, penyebut di bawah) di layar ujian, detail jawaban, pratinjau, dan hasil cetak. Data di Bank Soal tidak diubah. Tidak dikonversi: tanggal/nomor berantai (17/08/1945), nomor peraturan (UU No. 12/2020, Pasal 28/1945), angka lebih dari 3 digit, satuan (km/jam), dan bagian yang sudah di dalam `$...$`. Untuk mematikan, ubah `PECAHAN_OTOMATIS_ = false` di `app.js`.

## Soal figural: opsi berupa gambar (v11)
* **Impor Excel:** pada kolom Opsi A–E tulis `gambar:nama-file.png` (atau tautan gambar/Google Drive), lalu pilih semua file gambarnya di *Pilih Gambar Pendukung*. Boleh dengan keterangan: `gambar:a.png | Lingkaran`. Gambar yang tidak ditemukan dilaporkan sebagai peringatan. Pada file Word, tempel gambar langsung ke sel Opsi.
* **Gambar ditempel langsung di Excel (v13):** *Insert › Pictures*/Ctrl+V ke sel Opsi A–E atau kolom Gambar (juga gambar "Place in Cell" Excel 365) terbaca otomatis saat impor `.xlsx`; gambar yang sama dipakai sekali. Pojok kiri-atas gambar menentukan selnya. Format EMF/WMF tidak didukung (simpan sebagai PNG/JPG).
* **Tampilan:** bila semua opsi berupa gambar, opsi tampil sebagai **kisi kartu** (huruf + gambar masing-masing) di layar ujian, pratinjau, detail jawaban, dan cetak.
* **Alat pemotong gambar** (`alat-potong-gambar.html`, buka langsung di peramban): memecah satu gambar gabungan (soal + pilihan A–E) menjadi `nama_soal.png`, `nama_A.png` ... `nama_E.png` secara otomatis, lengkap dengan baris siap-tempel untuk Excel dan unduhan .zip.
* Sheet kedua template Excel kini bernama **Petunjuk** (memuat rumus dan gambar opsi).

## Tampilan Kelola Ujian (v14)
Daftar ujian dirapikan: judul bar dengan ringkasan (jumlah ujian & yang aktif), kolom Komposisi Soal selaras (TWK/TIU/TKP + total), token dengan tombol **salin**, jadwal Mulai/Selesai bertumpuk rapi, tombol aksi (Token Kelas, Ubah, Hapus) satu baris dengan ikon. Gaya disuntik dari `app.js` sehingga ikut tema yang dipilih.

## Ubah nama Mapel/Kategori & Paket, serta Leaderboard (v15)
* **Ubah nama Mapel/Kategori:** tombol ✎ di pojok kartu Bank Soal. Seluruh soal di dalamnya dipindahkan ke nama baru (bila nama sudah ada, digabung). Warna/token kartu ikut pindah. Bila nama lama memuat TWK/TIU/TKP dan nama baru tidak, muncul peringatan karena nama dipakai untuk mengenali subtes SKD.
* **Ubah nama Paket:** di halaman Kelola Soal, pilih paket pada filter *sub-kategori* lalu klik **Ubah Nama Paket**. Berlaku untuk semua soal berpaket itu (di semua kategori) dan ujian yang memakainya.
* **Leaderboard (guru):** menu baru **Leaderboard**: pilih ujian, filter kelas, tampilkan 10/25/50/semua; podium 3 teratas + tabel (TWK, TIU, TKP, total, waktu, status). Nilai terbaik tiap peserta; bila seri, yang lebih cepat selesai berada di atas. Saklar **Tampilkan ke siswa** mengatur apakah siswa melihatnya.
* **Leaderboard (siswa):** kartu *Leaderboard* di Dashboard Peserta (10 teratas + peringkat sendiri). Data siswa lain yang dikirim hanya nama, kelas, dan skor.
* **Code.gs berubah** (aksi `ubahNamaGrupSoal`, `getLeaderboard`, `getPengaturanLeaderboard`, `simpanPengaturanLeaderboard`): ganti isi, lalu *Deploy › Manage deployments › New version*.

## Soal tidak perlu dipecah per kategori: "Subtes" terpisah dari Kategori (v16)
* **Impor sekali jalan:** 110 soal TWK+TIU+TKP diimpor dari dalam satu mapel/paket (mis. **Simulasi 1**) dan **tetap di satu kartu**. Kolom **Subtes** (atau **Kategori**) di file berisi `TWK` / `TIU` / `TKP` menentukan subtes tiap soal; template Excel kini berjudul kolom *Subtes*. Bisa juga impor TIU saja / TWK saja / TKP saja.
* Kartu Bank Soal menampilkan rincian (mis. `TWK 30 · TIU 35 · TKP 45`); halaman Kelola Soal punya filter **Semua subtes**; form soal punya isian **Subtes SKD**.
* **Ujian:** pilih *Ambil soal dari Mapel/Kategori* (mis. Simulasi 1) lalu **Susun Soal**. **Ujian satu subtes:** isi 0 pada subtes lain (mis. TIU 35, TWK 0, TKP 0) — ambang kelulusan menyesuaikan otomatis (TIU 80), dan layar hasil/sertifikat hanya menampilkan subtes yang diujikan.
* **Menggabung kartu lama** TWK/TIU/TKP: gunakan tombol ✎ pada tiap kartu dan ganti namanya menjadi "Simulasi 1" — soal digabung dan tetap dikenali subtesnya.
* Soal lama (subtes dikenali dari nama kategori/tipe) tetap berfungsi tanpa diubah. Kolom `subtes` ditambahkan otomatis di sheet BankSoal.
* **Code.gs berubah:** ganti isi lalu *Deploy › Manage deployments › New version*.

## Dihapus dari versi sebelumnya
Seluruh fitur survei (Survei Karakter/Sulingjar) dan identitas ANBK/TKA/sekolah. Sheet `Survei`/`PaketSurvei` lama tidak dipakai lagi (boleh dihapus manual).

## Catatan pengujian
Logika penilaian, alur peserta, impor Word (termasuk tabel bersarang, TKP, Kecukupan Data), hasil, dashboard, sertifikat, kartu, dan analisis materi
diuji otomatis pada Mode Lokal (jsdom) dan aksi server diuji dengan sheet tiruan. Tampilan visual belum dibandingkan piksel-demi-piksel dengan CAT BKN di browser nyata.

## v18
**Code.gs berubah — salin ulang ke Apps Script lalu Deploy > Manage deployments > Edit > New version** (URL tetap).
Unggah juga semua berkas web. Setelah itu guru yang sedang masuk perlu login ulang.

- **Akses guru diamankan.** Perintah guru (bank soal, data peserta, nilai, pengumuman, dll.) kini hanya diterima
  bila disertai token dari login guru. Token berlaku 6 jam sejak terakhir dipakai.
- **Ganti password bawaan `admin123`.** Pengamanan ini tidak berguna bila password bawaan masih dipakai.
- **Latihan boleh diulang.** Opsi per ujian di form ujian. Peserta mendapat tombol "Ulangi Latihan".
  Tiap percobaan tersimpan sebagai riwayat tersendiri dan ikut muncul di Rekap Nilai;
  papan peringkat mengambil nilai terbaik tiap peserta.

## v19 — Latihan disamakan dengan CBT TKA
**Code.gs berubah — salin ulang ke Apps Script lalu Deploy > Manage deployments > Edit > New version** (URL tetap).
Kolom `latihan` di sheet Sesi dibuat otomatis. Unggah juga semua berkas web (ada berkas baru `latihan-guru.js`).

Menggantikan perilaku v18:
- Percobaan pertama = nilai resmi. Setelah selesai, bila ujian ditandai **Jadikan Latihan Siswa**, peserta mendapat tombol **Latihan**.
- Latihan tidak masuk Rekap Nilai, Leaderboard, Analisis Soal, Analisis Materi, riwayat/grafik, maupun Pemantauan.
- Latihan tanpa token dan tetap tersedia setelah jadwal ujian lewat. Cabut centangnya untuk menutup latihan.
- Pelanggaran saat latihan dicatat tetapi tidak memblokir.
- Peserta melihat **Riwayat latihan**; guru melihat menu **Latihan Siswa**.
- Berbeda dari TKA: latihan tetap dinilai di server (kunci jawaban tidak dikirim ke HP peserta).

## v20 — Tutup celah keamanan
**Code.gs berubah — salin ulang ke Apps Script lalu Deploy > Manage deployments > Edit > New version** (URL tetap).
Unggah juga semua berkas web. Semua peserta dan guru perlu login ulang. Pasang di luar jam ujian.

- Catatan pelanggaran tidak lagi bisa dipakai menyisipkan skrip ke dashboard guru.
- Ujian resmi baru hanya dimulai bila token, status, dan jadwal benar (diperiksa server).
- Perintah peserta wajib memakai token login (berlaku 12 jam); peserta hanya bisa mengakses datanya sendiri.
- Jawaban yang dikirim lewat dari waktu ujian + 3 menit tidak dinilai; sesi diblokir/selesai tidak bisa ditimpa.
- Login salah 10 kali, atau token ujian salah 15 kali: tunggu 10 menit.
- Password `admin123` wajib diganti saat login (minimal 8 karakter).
- Teks kiriman tidak dijalankan sebagai rumus Google Sheets; server tidak lagi menerima aksi lewat URL (GET).
- Perbaikan bug lama: unggah foto orak-orik gagal di server karena pengaturan folder/batas foto tidak ada.

## v21 — Portal peserta bergaya CBT TKA

- Menu samping: Dashboard, Ujian Saya, Simulasi Selesai, Latihan, Grafik Perkembangan, Riwayat, Leaderboard, Analisis Materi, Saran, Keluar. Berkas baru: `portal-skd.js`, `portal-skd.css`.
- Unduh PDF Pembahasan (menu Simulasi Selesai): pilih semua soal atau yang salah saja, lalu pada dialog cetak pilih "Simpan sebagai PDF". Izin detail jawaban dan pembahasan dari guru tetap berlaku.
- Perbaikan: cetak/PDF detail jawaban siswa di portal guru gagal karena galat program.
- `Code.gs`: menambah garis rata-rata kelas pada grafik peserta. Perbarui deployment (Deploy → Manage deployments → Edit → New version) agar garis itu muncul.

## v22 — Disesuaikan dengan KepmenPANRB 674 Tahun 2026 (ditetapkan 20 November 2026)

- Pilihan Topik di Bank Soal mengikuti kisi-kisi per subtes. Perubahan dari 2024: TIU verbal "analogi" menjadi "penalaran induktif"; TIU figural "ketidaksamaan" menjadi "penalaran matriks".
- Form ujian: "Pemeriksaan kisi-kisi" (jumlah 30/35/45, materi yang belum ada, topik di luar kisi-kisi, TKP 5 pilihan). Hanya keterangan.
- Ambang batas tidak berubah: umum TWK 65, TIU 80, TKP 166; cum laude/diaspora total 311 dan TIU 85; disabilitas/putra-putri Papua total 286 dan TIU 60.
- Tombol "Lewatkan" menjadi "Lewatkan Soal Ini" seperti simulasi CAT BKN.
- Soal dan penilaian tidak diubah. `Code.gs` tidak berubah.

## v23 — Materi Belajar dan Foto Profil

**Wajib deploy ulang Code.gs**: salin `Code.gs` baru ke Apps Script, lalu Deploy → Manage deployments → Edit → New version. Sheet `Materi` dan `FotoProfil` dibuat otomatis.

- **Materi Belajar** (peserta) dan **Materi & Foto** (guru): unggah file (PDF, Word, PowerPoint, Excel, gambar, teks, MP3, MP4; maks. 8 MB) atau tempel link; pilih kelompok TWK/TIU/TKP/Umum, kelas penerima, dan jadwal terbit (WITA).
- File materi disimpan di folder Google Drive `CBT_SKD_Materi` dan bisa dibuka siapa saja yang memegang tautannya, termasuk bila materinya kemudian disembunyikan. Jangan unggah kunci jawaban atau dokumen rahasia.
- **Profil Saya**: dibuka dari menu samping, atau (di HP) dengan mengetuk nama di kanan atas. Foto diperkecil di perangkat lalu disimpan di sheet `FotoProfil`, bukan di Drive. Foto tampil di leaderboard 10 besar; guru bisa menghapusnya.
- Mode Lokal: file materi dibatasi 1,5 MB.

## v24 — Layar ujian mengikuti alur CAT BKN

Acuan: "Buku Panduan CAT" BKN terbitan 2018 (bkn.go.id). Tampilan CAT terbaru bisa berbeda; cocokkan dengan cat.bkn.go.id/simulasi. Hanya file web yang berubah, Code.gs tidak.

- Jawaban baru tersimpan setelah **Simpan dan Lanjutkan**. **Lewatkan Soal Ini** tidak menyimpan pilihan. Saat waktu habis, pilihan yang belum disimpan tidak ikut dinilai.
- Tombol Ragu-ragu dan Sebelumnya disembunyikan.
- Kotak nomor: merah belum dijawab, hijau sudah dijawab beserta hurufnya. Ada tombol On/Off.
- Kepala layar: nomor peserta (username), nama, batas waktu, jumlah soal, dijawab, belum dijawab, sisa waktu.
- **Selesai Ujian** aktif setelah semua soal dijawab, dengan konfirmasi Ya/Tidak.
- Pilihan aplikasi ini sendiri (tidak disebut di panduan): setelah soal terakhir kembali ke nomor 1; nomor dikelompokkan per 40; ukuran teks, anti-curang, dan watermark tetap ada.
- Keterangan "Pusat Pengembangan Sistem Seleksi" diganti menjadi "Latihan · bukan aplikasi resmi BKN".
- Perbaikan: popup "menjawab terlalu cepat" sebelumnya tampil tanpa gaya.

## v26

* Jawaban dikirim ke server pada setiap "Simpan dan Lanjutkan"; pengiriman yang gagal diulang otomatis. Yang dinilai setelah waktu habis hanya jawaban yang sempat sampai di server.
* Kumpul otomatis sesi yang ditinggal (Pengaturan guru, bawaan 10 menit, isi 0 untuk mematikan).
* Analisis Soal: pilihan sumber (simulasi resmi / latihan) dan urutan "paling sering salah".
* Bank Soal: Unduh Soal (cetak/PDF dan Word), dengan atau tanpa kunci.
* Perbaikan: cadangan jawaban di perangkat tidak lagi terhapus bila pengiriman gagal.
* Code.gs berubah: tempel ulang, lalu Deploy > Manage deployments > Edit > New version.

## v27

* Menu guru "Kelola Peserta": blokir manual, token untuk peserta terpilih, nonaktifkan akun, sampah peserta, saring data ganda, ganti nama/arsip kelas, jejak materi, mode pemeliharaan, tanda tangan sertifikat.
* Menghapus peserta atau kelas sekarang memindahkannya ke sampah (bisa dipulihkan).
* Analisis Materi: Laporan PDF.
* Code.gs berubah (ada sheet baru SampahSiswa dan JejakMateri, dibuat otomatis): tempel ulang lalu deploy versi baru.

## v28

* Pengaturan: Unduh dan Pulihkan Cadangan Data. Akun guru, berkas di Drive, dan pengaturan server tidak ikut; berkas cadangan memuat password peserta. Pulihkan hanya saat tidak ada ujian berjalan.
* Menu guru "Perkembangan Siswa": riwayat dan grafik skor tiap peserta.
* Code.gs berubah: tempel ulang lalu deploy versi baru.

## v29

* Perbaikan: tab Log Pelanggaran (per ujian) kosong di server GAS karena ada fungsi ganda di Code.gs.
* Perbaikan: Detail Pelanggaran per siswa di Mode Lokal.
* Daftar ujian guru dan Perkembangan Siswa lebih ringan membaca sheet Sesi.
* Code.gs berubah: tempel ulang lalu deploy versi baru.

## v30

* Perbaikan: sisa nama ikon CBT TKA (logo-test-*) di app.js dan pwa.js diganti ikon SKD.
* Login guru mengabaikan spasi pinggir dan huruf besar/kecil pada username.
* Setelah diunggah: hapus aplikasi yang sudah terpasang, lalu pasang ulang.
* Code.gs berubah: tempel ulang lalu deploy versi baru.

## v31

* Tampilan bergaya CBT TKA (navy dan emas): login, portal peserta, portal guru. Layar ujian CAT tidak diubah.
* Berkas baru: skd-mewah.css dan folder mewah/ (unggah bersama index.html).
* Code.gs tidak berubah dari v30.

## v32

* Notifikasi pojok kanan atas diganti pop up mewah di tengah layar (mewah/notif-mewah.js dan .css).
* Code.gs tidak berubah dari v30.

## v33

* Perbaikan: ikon tombol Mulai Simulasi pada halaman kosong peserta tampil terlalu besar.
* Code.gs tidak berubah dari v30.

## v34

* Contoh soal pada template Excel dan Word kini mewakili 21 materi KepmenPANRB 674/2026.
* Contoh skor TKP memakai angka 1-5 yang berbeda tiap opsi.
* HP: ujung menu peserta memudar sebagai tanda bisa digeser.
* Code.gs tidak berubah dari v30.

## v35

* Leaderboard guru: nama peserta pada podium juara kini terlihat.
* Rekap Nilai, cetak, dan Excel: keterangan Lulus/Tidak Lulus; kategori nilai sekolah (Istimewa, Remedial) dihapus.
* Dashboard: ujian aktif tanpa jadwal dihitung sedang berlangsung.
* Popup peringatan soal kurang tidak lagi tertulis "Gagal".
* Mode gelap: judul, label, dan nama pada beberapa halaman guru kini terbaca.
* Code.gs tidak berubah dari v30.

## v36

* Pembahasan, cetak, dan Excel: soal TKP ditampilkan sebagai "Skor X dari 5", bukan "Sebagian benar".
* Ringkasan jawaban menampilkan total skor TKP; "benar" hanya dihitung untuk TWK dan TIU.
* Pilihan TKP peserta yang belum berskor 5 diwarnai kuning, bukan merah.
* Analisis Soal: kolom disesuaikan untuk TKP (skor 5 dan skor 1-4).
* Code.gs tidak berubah dari v30.

## v37

* HP: menu peserta dibuka lewat tombol "Menu" (tidak perlu digeser lagi).
* Grafik skor: angka tidak bertumpuk dan lebih terbaca di layar HP.
* Titik warna pada pilihan garis grafik terlihat saat tombolnya aktif.
* Code.gs tidak berubah dari v30.

## v38

* Leaderboard guru: sembunyikan peserta per ujian (bisa ditampilkan lagi), Cetak/PDF, dan unduh Excel.
* Analisis Soal: unduh soal yang sering salah (TWK/TIU) atau TKP yang jarang skor 5, ke PDF atau Word.
* Latihan Siswa: ringkasan, kolom kenaikan skor, daftar peserta yang belum latihan, unduh Excel.
* Perbaikan: akun nonaktif tidak lagi ikut dihitung di Rekap Keikutsertaan.
* Code.gs BERUBAH: tempel Code.gs yang baru, lalu deploy versi baru.

## v39

* Layar ujian di HP: judul kolom tabel tidak lagi terpotong.
* Layar ujian di HP: opsi bergambar tampil dua kolom sehingga tidak perlu menggulir jauh.
* Code.gs tidak berubah sejak v38.
