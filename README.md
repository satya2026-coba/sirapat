# SIRAPAT — Sistem Informasi Prestasi Atlet

Web app statis untuk GitHub Pages + Google Apps Script + Google Sheets. Struktur data awal diambil dari file **Rekapitulasi Nilai Ni Putu Deya Maheswari.xlsx**: satu profil atlet dan 14 baris nilai. Nilai `-` dan catatan sumber yang belum tersedia dipertahankan sesuai file.

## Fitur
- Pendaftaran akun atlet mandiri tanpa kode aktivasi dan tanpa verifikasi manual.
- Login username/password; password disimpan sebagai hash SHA-256 dengan salt, bukan teks biasa.
- Setiap akun terikat ke satu `athlete_id`; backend memfilter hasil dan memvalidasi kepemilikan saat menghapus data.
- Atlet dapat menambahkan dan menghapus catatan nilai miliknya sendiri.
- Dashboard profil, total catatan, skor tertinggi, podium, dan grafik skor.
- Google Sheets sebagai penyimpanan.

> **Penting:** Pendaftaran tidak memerlukan kode maupun persetujuan pengelola. Setiap pendaftaran membuat profil atlet baru dengan `athlete_id` unik, mengaktifkan akun, lalu langsung membuat sesi login.

## A. Siapkan Google Spreadsheet dan Apps Script
1. Buat Google Spreadsheet baru, misalnya `Database SIRAPAT`.
2. Buka **Ekstensi → Apps Script**.
3. Hapus kode awal lalu salin seluruh isi `Code.gs` ke editor Apps Script.
4. Simpan. Pilih fungsi `setupDatabase` lalu klik **Run/Jalankan**. Berikan izin akses Google Sheets saat diminta.
5. Kembali ke Spreadsheet. Tiga sheet dibuat otomatis: `USERS`, `ATLET`, dan `NILAI`. Data profil Ni Putu Deya dan 14 baris nilai dari Excel dimasukkan otomatis saat sheet masih kosong.
6. Atlet dapat mendaftar langsung dari halaman web dengan mengisi nama lengkap, tanggal lahir, username, dan password. Sistem membuat profil atlet baru dan langsung mengarahkan atlet ke dashboard.
7. Jika menambah atlet baru, tambahkan profilnya pada sheet `ATLET` dengan `athlete_id` unik. Setelah atlet mendaftar, cocokkan identitasnya dan setujui akun melalui sheet `USERS`.
8. Deploy Apps Script: **Deploy → New deployment → Web app**.
   - Execute as: **Me** (akun pemilik spreadsheet).
   - Who has access: **Anyone** (diperlukan agar halaman GitHub dapat memanggil API; akun Google atlet tidak perlu diberi akses ke spreadsheet).
   - Klik Deploy dan salin URL yang berakhiran `/exec`.
9. Jangan membagikan spreadsheet kepada atlet. Hanya pengelola yang perlu akses langsung ke spreadsheet.

## B. Hubungkan frontend
1. Buka `app.js`.
2. Ganti `TEMPEL_URL_WEB_APP_APPS_SCRIPT_DI_SINI` pada konstanta `API_URL` dengan URL `/exec` hasil deployment.
3. Simpan perubahan.

## C. Unggah ke GitHub Pages
1. Buat repository GitHub baru, misalnya `sirapat-atlet`.
2. Unggah `index.html`, `style.css`, dan `app.js` ke root repository. (README dan Code.gs boleh ikut diunggah.)
3. Buka **Settings → Pages**.
4. Pada Build and deployment pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu Save.
5. Tunggu URL GitHub Pages aktif dan buka alamat yang ditampilkan GitHub.

## D. Alur penggunaan
1. Setiap akun baru otomatis mendapat profil baru di sheet `ATLET` dan status `APPROVED` di sheet `USERS`. Tidak ada langkah persetujuan manual.
2. Atlet membuka situs GitHub Pages, memilih **Daftar Atlet**, lalu mengisi nama lengkap, tanggal lahir, username, dan password minimal 8 karakter. Akun berstatus menunggu verifikasi.
3. Setelah berhasil, akun otomatis terhubung dengan `athlete_id`. Atlet hanya menerima profil dan catatan nilai miliknya.
4. Atlet login untuk melihat riwayat dan menambahkan catatan nilai. Data masuk ke Google Sheets.

## Catatan keamanan dan operasional
- Jangan mengubah backend menjadi endpoint yang dapat mengembalikan semua data atlet. API ini tidak menyediakan daftar semua atlet untuk akun biasa.
- Kode aktivasi sebaiknya unik, acak, dan dibagikan melalui jalur pribadi. Jika kode bocor sebelum digunakan, pengelola dapat menghapus baris kode tersebut dan membuat kode baru.
- Token login disimpan sementara di CacheService Apps Script dan di `sessionStorage` browser. Sesi berakhir setelah sekitar 6 jam atau saat cache dibersihkan.
- Password di-hash dengan SHA-256 + salt. Untuk penggunaan produksi berskala besar atau data yang sangat sensitif, gunakan backend autentikasi khusus dengan algoritma password hashing modern (mis. Argon2/bcrypt) dan audit keamanan.
- Google Apps Script memiliki kuota dan batas eksekusi. Untuk penggunaan ramai/produksi, pertimbangkan backend terkelola.
- Spreadsheet adalah sumber data utama. Buat salinan cadangan berkala.

## Troubleshooting koneksi GitHub Pages ↔ Apps Script
- Pastikan URL berakhiran `/exec`, bukan `/dev`.
- Deployment harus memiliki akses **Anyone** dan berjalan sebagai pemilik script.
- Frontend mengirim POST `text/plain` berisi JSON untuk menghindari preflight OPTIONS. Apps Script Content Service menggunakan redirect ke URL `script.googleusercontent.com`; browser harus dapat mengikuti redirect. Dokumentasi Google menjelaskan pola `doGet`/`doPost` dan Content Service: https://developers.google.com/apps-script/guides/web
- Jika browser menampilkan error CORS, cek Console/Network. Perilaku CORS/redirect dapat berbeda antar-browser dan deployment. Cara paling andal bila kendala ini muncul adalah menyajikan frontend melalui Apps Script HtmlService (bukan GitHub Pages) atau menambahkan backend perantara yang mendukung CORS. Jangan gunakan `mode: no-cors`, karena aplikasi tidak dapat membaca respons.
- Setelah mengubah `Code.gs`, buat versi deployment baru melalui **Deploy → Manage deployments → Edit → New version → Deploy**.

## Kolom database
- `ATLET`: `athlete_id, nama, tanggal_lahir, sasana, kontingen, sekolah, nomor_pertandingan`
- `NILAI`: `result_id, athlete_id, kejuaraan, nomor_pertandingan, nama_jurus, skor, peringkat, keterangan, created_at, updated_at`
- `USERS`: `user_id, username, password_hash, salt, athlete_id, created_at, active`


## Pendaftaran tanpa kode dan persetujuan akun

Versi ini tidak meminta kode aktivasi saat atlet mendaftar. Alur yang aman:
1. Atlet mengisi nama lengkap, tanggal lahir, username, dan password.
2. Baris baru masuk ke sheet `USERS` dengan `active=FALSE`, `athlete_id` kosong, dan `status=PENDING`.
3. Pengelola mencocokkan nama serta tanggal lahir dengan sheet `ATLET`.
4. Setelah cocok, pengelola mengisi `athlete_id` pada baris akun, mengubah `active` menjadi `TRUE`, dan `status` menjadi `APPROVED`.
5. Atlet kemudian dapat login dan hanya melihat data yang terkait dengan `athlete_id` tersebut.

Jika database versi lama sudah pernah dibuat, jalankan kembali `setupDatabase()` satu kali. Fungsi ini menambahkan kolom baru yang belum ada pada sheet `USERS` tanpa menghapus data lama. Pendaftaran baru akan tetap menunggu persetujuan.


## Perbaikan navigasi pendaftaran

Tab **Daftar Atlet** diperbaiki dengan penanganan klik terdelegasi, `type="button"`, atribut aksesibilitas, dan lapisan interaksi agar dapat diklik pada desktop maupun perangkat sentuh.


## Perbaikan penting tab Daftar Atlet (versi terbaru)

Penyebab tab tidak merespons adalah skrip JavaScript berhenti saat inisialisasi karena mencoba mengakses elemen `#year` yang tidak tersedia pada halaman. Inisialisasi tahun sekarang dibuat aman (opsional), sehingga event handler tab tetap dipasang. Tombol tab juga memakai handler langsung dan fallback `onclick`.


## Pendaftaran otomatis tanpa verifikasi (versi terbaru)

1. Atlet mengisi nama lengkap, tanggal lahir, username, dan password.
2. Backend memeriksa username unik (dengan penguncian proses agar pendaftaran bersamaan tidak membuat username ganda).
3. Sistem selalu membuat baris profil BARU di sheet `ATLET` dengan `athlete_id` acak yang unik. Sistem tidak mencocokkan nama dengan profil lama dan tidak menghubungkan akun ke data atlet lain.
4. Sistem membuat akun `USERS` dengan `active=TRUE`, `status=APPROVED`, serta `athlete_id` profil baru.
5. Atlet langsung login dan masuk ke dashboard.

Profil baru hanya berisi nama dan tanggal lahir; kolom sasana, kontingen, sekolah, dan nomor pertandingan dapat dilengkapi kemudian. Data prestasi lama tetap melekat pada `athlete_id` lama dan tidak otomatis berpindah ke profil baru.

**Catatan akun lama:** akun yang sudah terdaftar sebelum pembaruan dan masih berstatus `PENDING` tidak otomatis dipasangkan ke profil baru. Pembaruan ini berlaku otomatis untuk pendaftaran baru.


## Foto profil atlet

- Dashboard menyediakan tombol **Ganti foto profil**.
- Format yang diterima: JPG, PNG, WEBP; ukuran maksimal 2 MB.
- Foto disimpan sebagai file **private** pada folder Google Drive `SIRAPAT_Foto_Atlet`.
- Sheet `ATLET` menyimpan `foto_file_id`; kolom `foto_url` berisi penanda `PRIVATE`.
- Backend membaca foto dengan hak akses pemilik aplikasi dan mengirimkannya sebagai data URL hanya ke akun atlet yang sedang login.
- Tidak perlu mengubah izin file menjadi `Anyone with the link`; ini menghindari penolakan kebijakan berbagi eksternal Google Workspace.
- Saat foto diganti, file foto sebelumnya untuk profil tersebut dipindahkan ke Sampah Drive.
- Jalankan `setupDatabase()` setelah mengganti `Code.gs` agar kolom foto ditambahkan dan folder Drive dibuat.
- Jika perlu memberi izin Drive secara terpisah, jalankan `authorizeDriveAccess()` dari editor Apps Script dan setujui permintaan akses.
- Deploy Apps Script sebagai Web App dengan **Execute as: Me** agar operasi Drive menggunakan akun pemilik script, bukan akun setiap atlet.


## Perbaikan error akses Google Drive saat unggah foto

Versi ini tidak lagi memanggil `file.setSharing(ANYONE_WITH_LINK)`. Pada akun Google Workspace, kebijakan organisasi dapat melarang tautan publik sehingga pemanggilan tersebut menimbulkan `Access denied`. Foto kini disimpan private di Drive dan dikirim ke dashboard sebagai data URL melalui sesi login atlet. Dengan demikian foto tidak perlu dibuka untuk publik.

Pembaruan yang harus dilakukan:
1. Ganti `Code.gs` dan `app.js` dari ZIP terbaru.
2. Di Apps Script, jalankan `setupDatabase()` satu kali dan setujui izin Google Drive/Sheets.
3. Pastikan Web App diatur **Execute as: Me** dan akses pengguna sesuai kebutuhan aplikasi.
4. Deploy **New version**.
5. Refresh GitHub Pages. Foto lama yang sebelumnya sudah tersimpan akan tetap dapat dibaca selama file Drive-nya masih ada dan pemilik script memiliki akses.


## Pembaruan dashboard: grafik per nomor pertandingan

- Grafik perkembangan skor kini mengelompokkan catatan berdasarkan `nomor_pertandingan`.
- Setiap batang di dalam kelompok mewakili satu catatan kejuaraan pada nomor tersebut; skor ditampilkan di atas batang dan nama kejuaraan tersedia saat diarahkan.
- Setiap kelompok menampilkan skor terbaik untuk nomor pertandingan itu.
- Statistik dashboard menampilkan **Prestasi tertinggi** berdasarkan peringkat terbaik yang tercatat (peringkat terkecil). Label ditampilkan sebagai Juara 1/2/3 atau Peringkat N.
- Statistik **Skor tertinggi** tetap menampilkan skor angka tertinggi dari seluruh catatan.


## Profil atlet dapat diisi saat daftar dan diedit

- Form pendaftaran kini menyediakan kolom sasana, kontingen, sekolah, dan nomor pertandingan selain nama dan tanggal lahir.
- Dashboard Profil Atlet memiliki tombol **Edit profil** untuk memperbarui nama, tanggal lahir, sasana, kontingen, sekolah, dan nomor pertandingan.
- Perubahan profil disimpan ke baris `athlete_id` milik sesi login, bukan ke profil atlet lain.
- Backend menambahkan aksi `updateProfile`; setelah memperbarui, data dashboard dimuat ulang.
- Grafik menandai skor tertinggi pada setiap kelompok nomor pertandingan dengan warna emas. Arahkan kursor ke batang untuk melihat tooltip bawaan browser berisi nama kejuaraan, nomor, skor, dan peringkat secara utuh.


## Perbaikan validasi tanggal lahir pada pendaftaran

Validasi tanggal lahir di `Code.gs` sebelumnya memiliki escape karakter yang berlebih pada pola regex sehingga tanggal format standar HTML date (`YYYY-MM-DD`) ditolak. Pola validasi telah diperbaiki dan pemeriksaan sintaks `Code.gs` serta `app.js` berhasil.
