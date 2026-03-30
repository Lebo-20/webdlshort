# ShortDrama - Web Platform Streaming Drama Pendek (9:16)

ShortDrama adalah platform web streaming modern yang dirancang khusus untuk video drama vertikal berdurasi pendek. Proyek ini mengedepankan desain visual yang premium, pengalaman pengguna yang intuitif, dan pemutaran video yang mulus.

## Fitur Utama

- **Media Player 9:16**: Pemutar video vertikal yang responsif dengan kontrol minimalis.
- **Desain Premium**: Menggunakan glassmorphism, animasi mikro, dan skema warna gelap yang mewah.
- **Dukungan API**: Integrasi mudah dengan backend melalui service layer yang terorganisir.
- **Struktur Proyek Bersih**: Pemisahan yang jelas antara komponen, halaman, gaya, dan logika bisnis.

## Struktur Direktori

```
my-vertical-drama-app/
├── public/              # Aset statis
├── src/
│   ├── components/      # Komponen UI utama
│   ├── pages/           # Halaman aplikasi
│   ├── styles/          # File CSS global & komponen
│   ├── services/        # Service API
│   ├── utils/           # Utility dan Helper
│   └── hooks/           # Custom React hooks
└── .env                 # Konfigurasi lingkungan
```

## Cara Memulai (Local Development)

1. **Instalasi Dependensi**
   ```bash
   npm install
   ```

2. **Jalankan Server Development**
   ```bash
   npm run dev
   ```

3. **Build untuk Produksi**
   ```bash
   npm run build
   ```

## Konfigurasi API

Ganti URL API dasar di file `.env`:
```
VITE_API_BASE_URL=https://captain.sapimu.au/
```
