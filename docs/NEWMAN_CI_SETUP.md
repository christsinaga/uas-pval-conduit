# Newman dan CI PVAL

Berkas yang ditambahkan:
- `Conduit_API_Modul_B_D.json`: koleksi Postman utama (51 request) dari koleksi revisi yang tersedia.
- `Conduit_Newman_DataDriven.json`: pengujian registrasi dan login menggunakan data CSV, termasuk validasi JSON Schema pada respons registrasi.
- `Newman_DataDriven_Auth.csv`: lima variasi akun uji.
- `.github/workflows/ci.yml`: workflow untuk unit test, menjalankan API, Newman utama, serta Newman data-driven.

## Cara menjalankan lokal

1. Pastikan PostgreSQL aktif dan `DATABASE_URL` mengarah ke database uji kosong.
2. Jalankan `npx prisma generate` lalu `npx prisma migrate deploy`.
3. Jalankan API dengan `npx nx serve api`.
4. Di terminal lain jalankan:

```bash
npx --yes newman run ./Conduit_API_Modul_B_D.json --env-var base=http://127.0.0.1:3000/api
npx --yes newman run ./Conduit_Newman_DataDriven.json --iteration-data ./Newman_DataDriven_Auth.csv --env-var base=http://127.0.0.1:3000/api
```

## Catatan verifikasi

Workflow dan koleksi ini disiapkan sebagai konfigurasi. Hasil Newman terbaru belum boleh dinyatakan lulus sebelum workflow dijalankan pada repository dan hasil log/artifact diperiksa. Koleksi utama memiliki request yang bergantung pada urutan dan state database; bila ada assertion gagal, sesuaikan ekspektasi hanya berdasarkan perilaku API yang benar-benar teramati. Data CSV memakai email domain `example.test` dan dibuat untuk database CI yang bersih. Jangan jalankan berulang pada database lokal yang sudah berisi akun yang sama tanpa membersihkan database uji.
