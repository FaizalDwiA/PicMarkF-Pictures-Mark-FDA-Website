# PicMarkF - Pictures Mark FDA (100% Client-Side Image Watermarker)

Aplikasi web modern, cepat, dan aman untuk membubuhkan tanda air (*watermark*) berupa teks atau logo kustom secara instan langsung di peramban Anda. Aplikasi ini berjalan 100% di sisi klien menggunakan HTML5 Canvas API tanpa membutuhkan server backend atau database eksternal apa pun, menjamin pemrosesan gambar yang sangat aman dan cepat.

## Fitur Utama

- **Antarmuka Dual-Panel Modern**: Layout dasbor elegan dengan panel kontrol detail di sisi kiri dan area pratinjau responsif (Live Preview) waktu nyata dengan opsi zoom/fit di sisi kanan.
- **Watermark Teks Kustom**:
  - Konten teks dinamis.
  - Pengaturan tipografi lengkap (Arial, Roboto, Georgia, Monospace, Montserrat, dll.) lengkap dengan ketebalan (*weight*) dan ukuran teks (*slider*).
  - Skema warna lengkap dengan pemilih warna kustom, transparansi/keburaman (*opacity* 0-100%), coretan (*stroke*), dan bayangan (*shadow*) teks.
- **Watermark Logo / Gambar**:
  - Unggah logo eksternal (sangat direkomendasikan file PNG dengan transparansi).
  - Skala ukuran logo relatif terhadap gambar utama.
  - Kontrol keburaman logo kustom.
- **Penempatan & Posisi Presisi (Untuk Teks & Gambar)**:
  - **Quick Grid Alignment**: Sistem grid 3x3 untuk penempatan instan di 9 titik utama (Atas-Kiri, Tengah, Bawah-Kanan, dsb).
  - **Manual Fine-Tuning**: Slider offset koordinat X dan Y untuk penyesuaian margin yang sangat presisi.
  - **360-degree Rotation**: Slider pemutar sudut watermark untuk diletakkan secara miring atau diagonal.
  - **Tiled/Grid Pattern Layout**: Opsi perulangan atau pola ubin (*repeated tile pattern*) di seluruh lembar gambar untuk perlindungan hak cipta gambar yang mutlak.
- **Batch Processing & Ekspor Massal**:
  - Pratinjau antrean gambar (*thumbnail strip*) di bagian bawah guna berpindah antar gambar dengan cepat.
  - Retensi format ekspor asli (JPEG, PNG, WebP) atau opsi konversi massal format output.
  - Fungsi unduh per gambar secara individu atau ekspor massal seluruh antrean gambar ke dalam satu file ZIP secara instan via pustaka `JSZip`.
- **Branding Premium & SEO/OG Metadata Lengkap**:
  - Dukungan logo web kustom menggunakan file `img/logo.webp` di header dengan mekanisme *fallback* CSS otomatis jika logo belum diunggah.
  - Metadata Open Graph (OG) dan Twitter Cards yang sangat detail sehingga logo dan informasi website otomatis muncul secara elegan ketika link website di-copy-paste ke media sosial (WhatsApp, Telegram, Discord, Facebook, Twitter).
  - Favicon web otomatis memuat logo kustom `img/logo.webp` Anda.

---

## Prasyarat Teknis

Pastikan Anda telah menginstal lingkungan berikut di komputer lokal Anda:
- **Node.js**: Versi 18 atau lebih tinggi.
- **npm**: Versi 9 atau lebih tinggi.

---

## Panduan Instalasi & Menjalankan Aplikasi

Ikuti langkah-langkah di bawah ini untuk memasang dependen dan menjalankan server pengembangan lokal:

1. **Instalasi Dependensi**:
   Buka terminal di direktori root proyek ini, kemudian jalankan perintah berikut untuk menginstal seluruh pustaka yang diperlukan:
   ```bash
   npm install
   ```

2. **Menjalankan Server Pengembangan Lokal**:
   Jalankan perintah berikut untuk mengaktifkan server lokal (*hot reload* didukung oleh Vite):
   ```bash
   npm run dev
   ```
   Buka peramban Anda dan kunjungi halaman pengujian lokal di:
   [http://localhost:3000](http://localhost:3000)

3. **Kompilasi ke File Produksi**:
   Untuk mengompilasi dan membendel semua kode sumber ke file bersih yang siap di-deploy, jalankan perintah ini:
   ```bash
   npm run build
   ```
   Proses build ini secara otomatis akan membersihkan file lama, mengompilasi semua aset dari direktori `web-src/` dengan optimal, dan meletakkan output `index.html` dan folder `/assets` langsung di root folder proyek ini.

---

## Panduan Lengkap Deploy ke GitHub Pages

Karena semua file build hasil kompilasi ditaruh langsung di folder root proyek ini, proses hosting ke GitHub Pages menjadi sangat mudah:

1. **Buat Repositori Baru**:
   Buat repositori publik baru di akun GitHub Anda (misalnya: `picmarkf`).

2. **Commit dan Push Proyek**:
   Buka terminal di root proyek, inisialisasi repositori git, jalankan add, commit, dan push ke repositori GitHub Anda:
   ```bash
   git init
   git add .
   git commit -m "Initial release of PicMarkF"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA_REPOSITORI.git
   git push -u origin main
   ```

3. **Aktifkan Fitur GitHub Pages**:
   - Masuk ke dasbor repositori Anda di GitHub.
   - Buka tab **Settings** -> bagian kiri pilih menu **Pages**.
   - Di bagian **Build and deployment**, pada pilihan **Source**, pilih **Deploy from a branch**.
   - Di bagian **Branch**, pilih branch `main` (atau branch utama Anda) dan pilih map root `/ (root)`.
   - Tekan tombol **Save**.

4. **Selesai**:
   Tunggu 1-2 menit, GitHub akan merilis situs Anda secara global. Alamat URL aplikasi Anda akan terlihat seperti:
   `https://USERNAME.github.io/NAMA_REPOSITORI/`
