# Soccer Scrapper Image

Service Node.js dan TypeScript untuk sinkronisasi gambar data sepak bola.
Project ini menggunakan spesifikasi dasar yang sama dengan `soccer-scrapper`,
tetapi implementasi service sync sengaja masih dikosongkan.

## Teknologi

- Node.js
- Express
- TypeScript
- MongoDB dan Mongoose
- Puppeteer

## Struktur

```text
soccer-scrapper-image/
├── src/
│   ├── controllers/
│   ├── db/
│   ├── interfaces/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── services/
│   │   └── image-sync.service.ts
│   ├── app.ts
│   └── server.ts
├── .env.example
├── package.json
└── tsconfig.json
```

Seluruh interface dan model dari project utama tersedia sebagai dasar relasi
data. `image-sync.service.ts` masih berupa module kosong:

```ts
export {};
```

Server hanya melakukan:

```text
Membaca environment variable
              ↓
Menghubungkan MongoDB
              ↓
Menjalankan Express
```

Tidak ada proses scraping atau sinkronisasi yang berjalan otomatis.

## Instalasi

```bash
cd soccer-scrapper-image
npm install
```

## Environment

Salin nilai yang diperlukan dari `.env.example` ke `.env` dan sesuaikan
konfigurasi lokal.

```dotenv
PORT=3000
PUPPETEER_HEADLESS=true
```

## Menjalankan

```bash
npm run dev
```

Memilih satu dokumen untuk sinkronisasi gambar:

```bash
npm run dev -- --sync=player
npm run dev -- --sync player
npm run dev -- --player
```

Target yang tersedia:

```text
country
league
cup
team
player
coach
stadium
referee
```

Nama plural juga diterima, misalnya `--sync=players`. Pemilih target sudah
aktif, tetapi implementasi scraping dan penyimpanan gambar masih berupa
placeholder kosong.

Health check tersedia melalui:

```text
GET http://localhost:3000/health
```

Response:

```json
{
  "status": "ok"
}
```

## Menambahkan Sync

Implementasi sinkronisasi gambar nantinya dilengkapi di:

```text
src/services/image-sync.service.ts
```

Controller dan route dapat diaktifkan setelah kontrak service sync selesai
ditentukan.
