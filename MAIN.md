# Rancangan Game Adventure Edukasi SD

Dokumen ini berisi keputusan yang perlu dirancang sebelum implementasi dimulai. Isi bagian **Keputusan** saat menentukan arah proyek; hal yang belum diputuskan dapat dibiarkan sebagai pertanyaan terbuka.

## Konteks awal

- **Platform:** game web menggunakan Next.js.
- **Target pengguna:** anak Sekolah Dasar kelas 1–6.
- **Materi awal:** Bahasa Inggris, Matematika, dan IPAS.
- **Pembagian materi:** Fase 1 (kelas 1–2), Fase 2 (kelas 3–4), dan Fase 3 (kelas 5–6).
- **Sumber soal:** `Soal_Web_Game_SD_Lengkap.docx`, berisi 90 soal.
- **Arah visual:** ceria dan ramah anak, terinspirasi tampilan Scratch. Asumsi awalnya adalah game petualangan dengan karakter dan interaksi sederhana, bukan editor pemrograman blok.

## 1. Tetapkan tujuan dan batas permainan

Tentukan hasil yang ingin dicapai agar fitur dan desain tetap terarah.

- Apa tujuan belajar utama: latihan, pengenalan materi, atau evaluasi?
- Apakah pemain bermain sendiri atau didampingi guru/orang tua?
- Perangkat apa yang menjadi prioritas: ponsel, tablet, laptop, atau semuanya?
- Apakah game harus bisa dimainkan tanpa koneksi internet?
- Fitur apa yang wajib ada di versi pertama, dan apa yang bisa ditunda?

**Keputusan**

- Tujuan belajar:
- Pengguna utama:
- Perangkat prioritas:
- Batas fitur versi pertama:

## 2. Rancang konsep petualangan

Pilih tema dan hubungan antara petualangan dengan kegiatan menjawab soal.

- Siapa karakter pemain dan apa tujuan petualangannya?
- Apa yang menjadi penghalang atau misi yang harus diselesaikan?
- Apakah setiap fase kelas menjadi dunia tersendiri?
- Apakah mata pelajaran menjadi area, misi, atau jalur level di dalam dunia?
- Bagaimana pemain membuka misi berikutnya: berurutan, bebas memilih, atau setelah mencapai skor tertentu?

**Keputusan**

- Tema/dunia:
- Karakter dan tujuan:
- Struktur fase, mata pelajaran, dan level:
- Aturan membuka level:

## 3. Tinjau dan siapkan materi soal

Periksa soal sebelum dijadikan konten game, agar setiap soal jelas dan layak untuk kelompok kelasnya.

- Verifikasi teks, pilihan jawaban, dan kunci jawaban untuk semua 90 soal.
- Pastikan tingkat kesulitan sesuai dengan fase kelas.
- Tentukan apakah urutan soal tetap atau diacak.
- Tentukan apakah semua soal wajib dijawab untuk menyelesaikan misi.
- Tambahkan gambar atau konteks untuk soal yang merujuk pada sesuatu yang tidak terlihat. Contohnya, beberapa soal Bahasa Inggris bertanya “What fruit/color/shape is this?” tanpa menyertakan gambar.
- Tentukan apakah diperlukan petunjuk, pembacaan soal, atau penjelasan singkat setelah menjawab.

**Keputusan**

- Soal diacak atau berurutan:
- Jumlah soal per misi:
- Perlu gambar/audio/petunjuk:
- Cara memeriksa dan menyetujui kunci jawaban:

## 4. Gambar alur pemain

Tuliskan urutan layar dan tindakan pemain dari awal sampai selesai. Alur awal yang bisa dipertimbangkan:

1. Beranda dan tombol mulai.
2. Pilih fase kelas.
3. Pilih dunia atau mata pelajaran.
4. Lihat tujuan/instruksi misi.
5. Jawab soal dan terima umpan balik.
6. Selesaikan misi dan lihat hasil.
7. Pilih lanjut, ulangi, atau kembali ke peta.

Pertimbangkan juga cara pemain keluar dari misi, melanjutkan permainan, dan kembali setelah jawaban salah.

**Keputusan**

- Layar yang diperlukan:
- Alur saat jawaban benar:
- Alur saat jawaban salah:
- Cara mengulang atau keluar dari misi:

## 5. Tentukan aturan permainan dan umpan balik

Buat aturan sederhana dan konsisten, khususnya untuk pemain yang lebih muda.

- Apakah pemain mendapat skor, bintang, lencana, atau hadiah visual?
- Apakah jawaban salah mengurangi skor, memberi kesempatan ulang, atau hanya menampilkan penjelasan?
- Apakah tersedia batas waktu? Untuk versi awal, tanpa timer dapat mengurangi tekanan.
- Bagaimana skor dihitung dan bagaimana misi dinyatakan selesai?
- Gunakan pesan singkat yang mendukung dan tidak mempermalukan pemain.

**Keputusan**

- Sistem skor/hadiah:
- Batas waktu:
- Kesempatan menjawab ulang:
- Syarat menyelesaikan misi:

## 6. Rancang tampilan, suara, dan interaksi

Pastikan tampilan menarik sekaligus mudah digunakan anak.

- Pilih gaya karakter, latar, warna, ikon, dan tipografi.
- Tentukan apakah jawaban dipilih dengan tombol besar, kartu, atau interaksi lain.
- Pastikan teks terbaca jelas dan kontrol dapat digunakan dengan sentuhan.
- Tentukan penggunaan musik, efek suara, dan narasi; sediakan cara untuk mematikan suara.
- Catat aset yang perlu dibuat atau diperoleh, seperti ilustrasi buah, bentuk, karakter, dan latar dunia.

**Keputusan**

- Gaya visual:
- Cara memilih jawaban:
- Musik/narasi/efek suara:
- Daftar aset yang dibutuhkan:

## 7. Tentukan progres dan penyimpanan

Putuskan informasi apa yang perlu diingat di antara sesi permainan.

- Apakah progres cukup disimpan pada perangkat atau perlu akun?
- Data apa yang disimpan: level terbuka, skor, bintang, atau riwayat jawaban?
- Apakah beberapa anak perlu memiliki profil terpisah?
- Apakah guru/orang tua perlu melihat ringkasan hasil?

Untuk versi pertama, pertimbangkan mulai tanpa akun dan tanpa papan peringkat. Fitur tersebut dapat ditambahkan jika memang diperlukan dan aspek privasinya sudah dirancang.

**Keputusan**

- Perlu akun:
- Data yang disimpan:
- Perlu profil atau laporan:

## 8. Pertimbangkan aksesibilitas dan keamanan anak

- Gunakan instruksi singkat dan navigasi yang konsisten.
- Jangan hanya mengandalkan warna untuk membedakan jawaban atau status.
- Sediakan kontrol suara dan animasi yang tidak mengganggu.
- Hindari meminta nama lengkap, alamat, lokasi, atau data pribadi yang tidak diperlukan.
- Jika kelak ada akun, analitik, atau fitur sosial, tentukan kebutuhan privasi dan persetujuan orang tua/guru sebelum implementasi.

**Keputusan**

- Kebutuhan aksesibilitas:
- Data yang benar-benar diperlukan:
- Fitur yang perlu persetujuan orang tua/guru:

## 9. Tetapkan kriteria versi pertama

Gunakan daftar ini untuk menyepakati kapan rancangan siap dilanjutkan ke implementasi.

- [ ] Tema dan alur petualangan sudah dipilih.
- [ ] Struktur fase, mata pelajaran, dan misi sudah ditentukan.
- [ ] Teks soal dan kunci jawaban sudah ditinjau.
- [ ] Soal yang memerlukan gambar atau konteks sudah dilengkapi.
- [ ] Aturan skor, jawaban salah, dan penyelesaian misi sudah disepakati.
- [ ] Daftar layar dan aset visual/audio sudah dibuat.
- [ ] Keputusan penyimpanan progres dan data pemain sudah dibuat.
- [ ] Fitur yang masuk dan tidak masuk versi pertama sudah jelas.

## Rancangan awal yang disarankan

Agar versi pertama tetap terukur, pertimbangkan untuk memulai dengan satu pemain tanpa akun, peta dunia sederhana, tiga fase kelas, pilihan mata pelajaran, soal pilihan ganda, umpan balik langsung, serta progres lokal. Tunda fitur seperti multiplayer, papan peringkat, akun, dan editor konten sampai kebutuhan dasarnya terbukti.
